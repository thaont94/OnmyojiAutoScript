"""Windows launcher for the optional side-by-side DirectML runtime."""
import ctypes as ct
import os
from pathlib import Path
import runpy
import sys
import uuid


def adapters():
    """Return DXGI indices used by DirectML, which can differ from Task Manager."""
    ptr = ct.c_void_p

    def method(obj, index, *args):
        table = ct.cast(obj, ct.POINTER(ct.POINTER(ptr))).contents
        return ct.WINFUNCTYPE(ct.c_long, ptr, *args)(table[index])

    class Description(ct.Structure):
        _fields_ = [("name", ct.c_wchar * 128), ("vendor", ct.c_uint),
                    ("device", ct.c_uint), ("subsys", ct.c_uint), ("revision", ct.c_uint),
                    ("dedicated", ct.c_size_t), ("system", ct.c_size_t),
                    ("shared", ct.c_size_t), ("luid", ct.c_uint64)]

    iid = uuid.UUID("7b7166ec-21c7-44ae-b21a-c9ae321ae369").bytes_le
    factory = ptr()
    if ct.WinDLL("dxgi").CreateDXGIFactory(iid, ct.byref(factory)) != 0:
        return []
    devices = []
    try:
        for i in range(32):
            adapter = ptr()
            if method(factory, 7, ct.c_uint, ct.POINTER(ptr))(factory, i, ct.byref(adapter)):
                break
            try:
                desc = Description()
                if not method(adapter, 8, ct.POINTER(Description))(adapter, ct.byref(desc)):
                    devices.append((i, desc.name))
            finally:
                method(adapter, 2)(adapter)
    finally:
        method(factory, 2)(factory)
    return devices


def main():
    root = Path(__file__).resolve().parent
    os.chdir(root)
    sys.path.insert(0, str(root))
    runtime = root / "dd-directml"
    if sys.version_info[:2] == (3, 10) and runtime.is_dir() and sys.platform == "win32":
        sys.path.insert(0, str(runtime))
        try:
            devices = adapters()
            print("DXGI", devices)
            for index, name in devices:
                if "2060 SUPER" in name.upper():
                    os.environ.setdefault("DD_GPU_ID", str(index))
                    break
        except (OSError, AttributeError, ValueError):
            print("Không đọc được danh sách GPU. Dùng thiết bị mặc định.")
    from module.server.demon_duel_field import classify
    import numpy as np
    try:
        _, backend = classify([np.zeros((56, 64, 3), np.uint8)])
        print("Global 7.0 · AI sân ·", backend, "· GPU", os.getenv("DD_GPU_ID", "0")
              if backend != "CPU" else "không được sử dụng")
    except Exception as error:
        print("Lỗi mô hình. Hãy thử start-vi.bat.", error)
        raise
    if "--check" in sys.argv:
        return
    if (root / "launch.py").exists():
        runpy.run_path(str(root / "launch.py"), run_name="__main__")
    else:
        sys.argv = ["server.py", "--host", "127.0.0.1", "--port", "22267"]
        print("http://127.0.0.1:22267/tool/demon-duel#truc-tiep")
        runpy.run_path(str(root / "server.py"), run_name="__main__")


if __name__ == "__main__":
    main()
