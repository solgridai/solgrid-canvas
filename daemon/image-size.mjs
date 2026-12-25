import fs from "node:fs";

// 只读文件头，避免为了尺寸解码整张图片。
export function imageSizeFromFile(file) {
    try {
        const fd = fs.openSync(file, "r");
        const buffer = Buffer.alloc(65536);
        const read = fs.readSync(fd, buffer, 0, buffer.length, 0);
        fs.closeSync(fd);
        return imageSizeFromBuffer(buffer.subarray(0, read));
    } catch {
        return null;
    }
}

export function imageSizeFromBuffer(bytes) {
    if (!bytes?.length) return null;
    if (bytes.length > 24 && bytes.slice(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
        return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
        let offset = 2;
        while (offset + 9 < bytes.length) {
            if (bytes[offset] !== 0xff) {
                offset += 1;
                continue;
            }
            const marker = bytes[offset + 1];
            if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
                return { width: bytes.readUInt16BE(offset + 7), height: bytes.readUInt16BE(offset + 5) };
            }
            const length = bytes.readUInt16BE(offset + 2);
            if (length < 2) return null;
            offset += 2 + length;
        }
    }
    if (bytes.length >= 30 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
        const chunk = bytes.toString("ascii", 12, 16);
        if (chunk === "VP8X" && bytes.length >= 30) {
            return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) };
        }
        if (chunk === "VP8 " && bytes.length >= 30) {
            return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
        }
        if (chunk === "VP8L" && bytes.length >= 25) {
            const bits = bytes.readUInt32LE(21);
            return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
        }
    }
    return null;
}
