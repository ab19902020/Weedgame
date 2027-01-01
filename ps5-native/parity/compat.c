// FreeBSD 11 symbols requested by Rust std. Use the SDK's unversioned equivalents.
#include <sys/types.h>
#include <sys/stat.h>
int county_stat(const char *path, struct stat *out){return stat(path,out);}
int county_fstat(int fd, struct stat *out){return fstat(fd,out);}
__asm__(".symver county_stat,stat@FBSD_1.0");
__asm__(".symver county_fstat,fstat@FBSD_1.0");
// No dynamic module enumeration for Rust panic backtraces in this title.
struct dl_phdr_info;
int dl_iterate_phdr(int (*cb)(struct dl_phdr_info*,size_t,void*),void *arg){
 (void)cb; (void)arg; return 0;
}
