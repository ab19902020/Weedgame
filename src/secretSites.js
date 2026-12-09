// (v1.7.14) where the secrets are (secrets.js): written by tools/world/place_secrets.mjs, don't edit by hand.
// GNOMES: twelve garden gnomes in back gardens (x, z, y ground, face: the way it looks); CROP: the crop circle's
// field near Barkham Wood; HILL: the high ground where the stranger waits; RIVER: open water for the thing in it
export const GNOMES = [
  {"x":367.4,"z":-5358.3,"y":48.6,"face":1.56,"site":244,"street":"Ruscombe Lane","area":"Ruscombe"},
  {"x":-1667.5,"z":-4666.1,"y":40.5,"face":-2.02,"site":211,"street":"High Street","area":"Charvil"},
  {"x":-2748.1,"z":-4158.8,"y":54.4,"face":1.04,"site":178,"street":"Glebe Lane","area":"Sonning"},
  {"x":9454.5,"z":515.9,"y":63,"face":-2.43,"site":145,"street":"Lincolnshire Gardens","area":"Bracknell town centre"},
  {"x":-6128.2,"z":-3726.6,"y":37.3,"face":1.38,"site":13,"street":"Ian Mikardo Way","area":"East Reading"},
  {"x":6186,"z":4991,"y":83.9,"face":1.37,"site":257,"street":"Nine Mile Ride","area":"Hanworth"},
  {"x":-6604.5,"z":4076,"y":49.5,"face":-1.51,"site":224,"street":"Cobham Drive","area":"Ryeish Green"},
  {"x":9362.5,"z":2973.2,"y":77.7,"face":2.99,"site":191,"street":"Wallingford Close","area":"Crown Wood"},
  {"x":-8375.4,"z":-2221.6,"y":49.4,"face":1.71,"site":158,"street":"Baker Street","area":"Reading West"},
  {"x":9235.5,"z":1685.7,"y":66,"face":-1.65,"site":26,"street":"Lily Hill Road","area":"Bullbrook"},
  {"x":-9150.7,"z":4222,"y":46.3,"face":0.84,"site":270,"street":"Mortimer Road","area":"Grazeley"},
  {"x":6162.7,"z":-1496.2,"y":52.6,"face":0.15,"site":204,"street":"","area":"Tickleback Row"},
];
export const CROP = {"x":-2013.5,"z":3679.6,"y":46.1,"road":"Wood Lane","fall":0.6};
export const HILL = {"x":8568,"z":4824,"y":104.6,"road":"Nine Mile Ride"};
export const RIVER = {"x":-3235.3,"z":-5452};
// a gnome's spot: no garden tree or shrub is dressed onto it (tileWorker.js)
export function onGnome(x, z, r = 0) { for (const g of GNOMES) if (Math.abs(g.x - x) < 1.4 + r && Math.abs(g.z - z) < 1.4 + r) return true; return false; }
