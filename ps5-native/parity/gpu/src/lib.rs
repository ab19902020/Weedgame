// All calls occur on the owner thread of the existing EGL context.
use std::{
    ffi::{c_char, c_void, CString},
    slice,
};
use w::util::DeviceExt;
use wgpu as w;
type Api = w::hal::api::Gles;
type Loader = extern "C" fn(*const c_char) -> *const c_void;
const EXT: w::Extent3d = w::Extent3d {
    width: 1920,
    height: 1080,
    depth_or_array_layers: 1,
};
const FORMAT: w::TextureFormat = w::TextureFormat::Rgba8Unorm;
const DEPTH: w::TextureFormat = w::TextureFormat::Depth24Plus;
struct Engine {
    d: w::Device,
    q: w::Queue,
    color: w::Texture,
    view: w::TextureView,
    depth: w::TextureView,
    pipeline: w::RenderPipeline,
    hud: w::RenderPipeline,
    sunlight: w::RenderPipeline,
    light_view: w::TextureView,
    light_depth: w::TextureView,
    light_group: w::BindGroup,
    instances: w::Buffer,
    ui: w::Buffer,
}
struct Resource {
    capacity: u32,
    v: w::Buffer,
    n: u32,
    group: w::BindGroup,
}
#[repr(C)]
struct Command {
    mesh: *const Resource,
    data: [f32; 16],
}
unsafe fn bytes<'a, T>(p: *const T, n: usize) -> &'a [u8] {
    slice::from_raw_parts(p.cast(), n * std::mem::size_of::<T>())
}
fn target(d: &w::Device, format: w::TextureFormat, usage: w::TextureUsages) -> w::Texture {
    d.create_texture(&w::TextureDescriptor {
        label: None,
        size: EXT,
        mip_level_count: 1,
        sample_count: 1,
        dimension: w::TextureDimension::D2,
        format,
        usage,
        view_formats: &[],
    })
}
fn pipeline(d: &w::Device, ui: bool, shadow: bool) -> w::RenderPipeline {
    let shader = d.create_shader_module(w::ShaderModuleDescriptor {
        label: Some(if ui { "county HUD" } else { "county world" }),
        source: w::ShaderSource::Wgsl(
            if ui {
                include_str!("ui.wgsl")
            } else {
                include_str!("world.wgsl")
            }
            .into(),
        ),
    });
    let attribs = w::vertex_attr_array![0=>Float32x3,1=>Unorm8x4];
    let gui = w::vertex_attr_array![0=>Float32x4,1=>Unorm8x4];
    let inst = w::vertex_attr_array![2=>Float32x4,3=>Float32x4,4=>Float32x4,5=>Float32x4];
    let layouts = [
        Some(w::VertexBufferLayout {
            array_stride: if ui { 20 } else { 16 },
            step_mode: w::VertexStepMode::Vertex,
            attributes: if ui { &gui } else { &attribs },
        }),
        Some(w::VertexBufferLayout {
            array_stride: 64,
            step_mode: w::VertexStepMode::Instance,
            attributes: &inst,
        }),
    ];
    d.create_render_pipeline(&w::RenderPipelineDescriptor {
        label: None,
        layout: None,
        vertex: w::VertexState {
            module: &shader,
            entry_point: Some(if shadow { "vsShadow" } else { "vs" }),
            compilation_options: Default::default(),
            buffers: &layouts[..if ui { 1 } else { 2 }],
        },
        primitive: Default::default(),
        depth_stencil: Some(w::DepthStencilState {
            format: DEPTH,
            depth_write_enabled: Some(!ui),
            depth_compare: Some(if ui {
                w::CompareFunction::Always
            } else {
                w::CompareFunction::Less
            }),
            stencil: Default::default(),
            bias: Default::default(),
        }),
        multisample: Default::default(),
        fragment: Some(w::FragmentState {
            module: &shader,
            entry_point: Some(if shadow { "fsShadow" } else { "fs" }),
            compilation_options: Default::default(),
            targets: &[Some(w::ColorTargetState {
                format: FORMAT,
                blend: ui.then_some(w::BlendState::ALPHA_BLENDING),
                write_mask: w::ColorWrites::ALL,
            })],
        }),
        multiview_mask: None,
        cache: None,
    })
}
#[no_mangle]
pub unsafe extern "C" fn rtc_start(loader: Loader) -> *mut c_void {
    let mut desc = w::InstanceDescriptor::new_without_display_handle();
    desc.backends = w::Backends::empty();
    let instance = w::Instance::new(desc);
    let Some(raw) = w::hal::gles::Adapter::new_external(
        |s| loader(CString::new(s).unwrap().as_ptr()),
        Default::default(),
    ) else {
        return std::ptr::null_mut();
    };
    let adapter = instance.create_adapter_from_hal::<Api>(raw);
    let info = adapter.get_info();
    println!("County wgpu adapter {:?} {}", info.backend, info.name);
    let Ok((d, q)) = pollster::block_on(adapter.request_device(&w::DeviceDescriptor {
        required_limits: w::Limits::downlevel_webgl2_defaults(),
        ..Default::default()
    })) else {
        return std::ptr::null_mut();
    };
    let color = target(
        &d,
        FORMAT,
        w::TextureUsages::RENDER_ATTACHMENT
            | w::TextureUsages::TEXTURE_BINDING
            | w::TextureUsages::COPY_SRC,
    );
    let view = color.create_view(&Default::default());
    let depth =
        target(&d, DEPTH, w::TextureUsages::RENDER_ATTACHMENT).create_view(&Default::default());
    let dynamic = |size| {
        d.create_buffer(&w::BufferDescriptor {
            label: None,
            size,
            usage: w::BufferUsages::VERTEX | w::BufferUsages::COPY_DST,
            mapped_at_creation: false,
        })
    };
    let pipeline_main = pipeline(&d, false, false);
    let light_view = target(
        &d,
        FORMAT,
        w::TextureUsages::RENDER_ATTACHMENT | w::TextureUsages::TEXTURE_BINDING,
    )
    .create_view(&Default::default());
    let light_depth =
        target(&d, DEPTH, w::TextureUsages::RENDER_ATTACHMENT).create_view(&Default::default());
    let light_group = d.create_bind_group(&w::BindGroupDescriptor {
        label: None,
        layout: &pipeline_main.get_bind_group_layout(1),
        entries: &[w::BindGroupEntry {
            binding: 0,
            resource: w::BindingResource::TextureView(&light_view),
        }],
    });
    let engine = Engine {
        light_view,
        light_depth,
        light_group,
        sunlight: pipeline(&d, false, true),
        view,
        color,
        depth,
        pipeline: pipeline_main,
        hud: pipeline(&d, true, false),
        instances: dynamic(64 * 512),
        ui: dynamic(20 * 30000),
        d,
        q,
    };
    Box::into_raw(Box::new(engine)).cast()
}
#[no_mangle]
pub unsafe extern "C" fn rtc_add(
    ptr: *mut c_void,
    p: *const u8,
    n: u32,
    pixels: *const u8,
    width: u32,
    height: u32,
    ui: bool,
) -> *mut c_void {
    let e = &*(ptr as *const Engine);
    let v = e.d.create_buffer_init(&w::util::BufferInitDescriptor {
        label: None,
        contents: if n == 0 {
            &[0; 16]
        } else {
            bytes(p, 16 * n as usize)
        },
        usage: w::BufferUsages::VERTEX | w::BufferUsages::COPY_DST,
    });
    let size = w::Extent3d {
        width,
        height,
        depth_or_array_layers: 1,
    };
    let rgba = (ui && width == 1536)
        || (!ui && ((width == 1024 && height == 1024) || (width == 2048 && height == 1536)));
    let tex = e.d.create_texture(&w::TextureDescriptor {
        label: None,
        size,
        mip_level_count: 1,
        sample_count: 1,
        dimension: w::TextureDimension::D2,
        format: if rgba {
            FORMAT
        } else {
            w::TextureFormat::R8Unorm
        },
        usage: w::TextureUsages::TEXTURE_BINDING | w::TextureUsages::COPY_DST,
        view_formats: &[],
    });
    e.q.write_texture(
        tex.as_image_copy(),
        bytes(pixels, (width * height) as usize * if rgba { 4 } else { 1 }),
        w::TexelCopyBufferLayout {
            offset: 0,
            bytes_per_row: Some(width * if rgba { 4 } else { 1 }),
            rows_per_image: None,
        },
        size,
    );
    let layout = if ui { &e.hud } else { &e.pipeline }.get_bind_group_layout(0);
    let view = tex.create_view(&Default::default());
    let group = e.d.create_bind_group(&w::BindGroupDescriptor {
        label: None,
        layout: &layout,
        entries: &[w::BindGroupEntry {
            binding: 0,
            resource: w::BindingResource::TextureView(&view),
        }],
    });
    Box::into_raw(Box::new(Resource {
        v,
        n,
        capacity: n,
        group,
    }))
    .cast()
}
#[no_mangle]
pub unsafe extern "C" fn rtc_pose(
    ptr: *mut c_void,
    res: *mut c_void,
    vertices: *const u8,
    n: u32,
) -> bool {
    let e = &*(ptr as *const Engine);
    let mesh = &mut *(res as *mut Resource);
    if mesh.capacity < n || vertices.is_null() {
        return false;
    }
    mesh.n = n;
    e.q.write_buffer(&mesh.v, 0, bytes(vertices, 16 * n as usize));
    true
}
#[no_mangle]
pub unsafe extern "C" fn rtc_free(p: *mut c_void) {
    if !p.is_null() {
        drop(Box::from_raw(p as *mut Resource))
    }
}
#[no_mangle]
pub unsafe extern "C" fn rtc_render(
    ptr: *mut c_void,
    cmd: *const c_void,
    n: usize,
    atlas: *const c_void,
    home: *const c_void,
    verts: *const u8,
    ui_count: u32,
    night: bool,
) -> u32 {
    let e = &*(ptr as *const Engine);
    let draws = slice::from_raw_parts(cmd as *const Command, n);
    let mut params = [[0f32; 16]; 512];
    for (i, draw) in draws.iter().enumerate() {
        params[i] = draw.data;
    }
    e.q.write_buffer(&e.instances, 0, bytes(params.as_ptr(), n));
    if ui_count > 0 {
        e.q.write_buffer(&e.ui, 0, bytes(verts, 20 * ui_count as usize));
    }
    let mut encoder = e.d.create_command_encoder(&Default::default());
    let sky = if night {
        w::Color {
            r: 0.045,
            g: 0.068,
            b: 0.125,
            a: 1.,
        }
    } else {
        w::Color {
            r: 0.63,
            g: 0.77,
            b: 0.89,
            a: 1.,
        }
    };
    {
        let mut pass = encoder.begin_render_pass(&w::RenderPassDescriptor {
            label: None,
            color_attachments: &[Some(w::RenderPassColorAttachment {
                view: &e.light_view,
                depth_slice: None,
                resolve_target: None,
                ops: w::Operations {
                    load: w::LoadOp::Clear(w::Color::WHITE),
                    store: w::StoreOp::Store,
                },
            })],
            depth_stencil_attachment: Some(w::RenderPassDepthStencilAttachment {
                view: &e.light_depth,
                depth_ops: Some(w::Operations {
                    load: w::LoadOp::Clear(1.),
                    store: w::StoreOp::Discard,
                }),
                stencil_ops: None,
            }),
            ..Default::default()
        });
        pass.set_pipeline(&e.sunlight);
        for (i, c) in draws.iter().enumerate() {
            let mesh = &*c.mesh;
            let k = c.data[12] as i32;
            if c.data[15] == 13. || !matches!(k, 0 | 7 | 8 | 11 | 12 | 14) {
                continue;
            }
            pass.set_vertex_buffer(0, mesh.v.slice(..));
            pass.set_vertex_buffer(1, e.instances.slice(i as u64 * 64..i as u64 * 64 + 64));
            pass.draw(0..mesh.n, 0..1);
        }
    }
    {
        let mut pass = encoder.begin_render_pass(&w::RenderPassDescriptor {
            label: None,
            color_attachments: &[Some(w::RenderPassColorAttachment {
                view: &e.view,
                depth_slice: None,
                resolve_target: None,
                ops: w::Operations {
                    load: w::LoadOp::Clear(sky),
                    store: w::StoreOp::Store,
                },
            })],
            depth_stencil_attachment: Some(w::RenderPassDepthStencilAttachment {
                view: &e.depth,
                depth_ops: Some(w::Operations {
                    load: w::LoadOp::Clear(1.),
                    store: w::StoreOp::Discard,
                }),
                stencil_ops: None,
            }),
            ..Default::default()
        });
        pass.set_pipeline(&e.pipeline);
        pass.set_bind_group(1, &e.light_group, &[]);
        for (i, c) in draws.iter().enumerate() {
            let mesh = &*c.mesh;
            pass.set_bind_group(0, &mesh.group, &[]);
            pass.set_vertex_buffer(0, mesh.v.slice(..));
            pass.set_vertex_buffer(1, e.instances.slice(i as u64 * 64..i as u64 * 64 + 64));
            pass.draw(0..mesh.n, 0..1);
        }
        if ui_count > 0 {
            pass.set_pipeline(&e.hud);
            pass.set_bind_group(0, &(*(atlas as *const Resource)).group, &[]);
            pass.set_vertex_buffer(0, e.ui.slice(..));
            if !home.is_null() {
                pass.set_bind_group(0, &(*(home as *const Resource)).group, &[]);
                pass.draw(0..6, 0..1);
                pass.set_bind_group(0, &(*(atlas as *const Resource)).group, &[]);
                pass.draw(6..ui_count, 0..1);
            } else {
                pass.draw(0..ui_count, 0..1);
            }
        }
    }
    e.q.submit([encoder.finish()]);
    let t = e.color.as_hal::<Api>().unwrap();
    match &t.inner {
        w::hal::gles::TextureInner::Texture { raw, .. } => raw.0.get(),
        _ => 0,
    }
}
#[no_mangle]
pub unsafe extern "C" fn rtc_flush(ptr: *mut c_void) {
    let e = &*(ptr as *const Engine);
    e.q.submit([]);
    let _ = e.d.poll(w::PollType::wait_indefinitely());
}
