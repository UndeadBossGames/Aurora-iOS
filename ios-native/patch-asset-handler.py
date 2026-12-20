#!/usr/bin/env python3
"""Makes Capacitor's local file server stream videos properly.

Stock WebViewAssetHandler answers every video request on the main thread and reads the whole
rest of the file into memory for open-ended Range requests ("bytes=0-"). For a big MP4 that
freezes the app for seconds and often makes WebKit give up. This patch answers media requests
from a background queue in small 206 pieces instead (the way a normal web server does).
"""
import re, sys

path = sys.argv[1]
src = open(path, encoding='utf-8').read()
if 'AuroraMediaStreamer' in src:
    print('asset handler already patched')
    sys.exit(0)

anchor = '        let fileUrl = URL.init(fileURLWithPath: startPath)\n'
if src.count(anchor) != 1:
    sys.exit('patch-asset-handler: anchor not found in ' + path)

hook = anchor + '''
        if isMediaExtension(pathExtension: url.pathExtension) && FileManager.default.fileExists(atPath: startPath) {
            AuroraMediaStreamer.serve(urlSchemeTask,
                                      fileUrl: fileUrl,
                                      localUrl: localUrl,
                                      mimeType: mimeTypeForExtension(pathExtension: url.pathExtension))
            return
        }
'''
src = src.replace(anchor, hook)

src += '''

// MARK: - Aurora: stream media files in pieces, off the main thread

final class AuroraMediaStreamer {
    private static let queue = DispatchQueue(label: "aurora.media.stream", qos: .userInitiated, attributes: .concurrent)
    private static let maxPiece = 4 * 1024 * 1024
    private static let streamPiece = 1024 * 1024

    static func serve(_ task: WKURLSchemeTask, fileUrl: URL, localUrl: URL, mimeType: String) {
        let rangeHeader = task.request.value(forHTTPHeaderField: "Range")
        queue.async {
            guard let size = (try? FileManager.default.attributesOfItem(atPath: fileUrl.path))?[.size] as? NSNumber,
                  let handle = try? FileHandle(forReadingFrom: fileUrl) else {
                fail(task)
                return
            }
            defer { try? handle.close() }
            let total = size.intValue

            var from = 0
            var to = total - 1
            var partial = false
            if let header = rangeHeader, header.lowercased().hasPrefix("bytes=") {
                let spec = String(header.dropFirst(6)).components(separatedBy: ",")[0].trimmingCharacters(in: .whitespaces)
                let parts = spec.components(separatedBy: "-")
                if parts.count == 2 {
                    if parts[0].isEmpty {
                        if let n = Int(parts[1]) { from = max(0, total - n) }
                    } else if let f = Int(parts[0]) {
                        from = f
                        if let t = Int(parts[1]) { to = min(t, total - 1) }
                    }
                    partial = true
                }
            }

            if total == 0 {
                respond(task, status: 200, localUrl: localUrl, headers: ["Content-Type": mimeType, "Content-Length": "0"], data: Data())
                return
            }

            if partial {
                if from >= total || from > to {
                    respond(task, status: 416, localUrl: localUrl, headers: ["Content-Range": "bytes */\\(total)", "Content-Length": "0"], data: Data())
                    return
                }
                let length = min(to - from + 1, maxPiece)
                var data = Data()
                do {
                    try handle.seek(toOffset: UInt64(from))
                    data = (try handle.read(upToCount: length)) ?? Data()
                } catch {
                    fail(task)
                    return
                }
                if data.isEmpty { fail(task); return }
                let last = from + data.count - 1
                let headers = [
                    "Content-Type": mimeType,
                    "Accept-Ranges": "bytes",
                    "Content-Range": "bytes \\(from)-\\(last)/\\(total)",
                    "Content-Length": String(data.count),
                    "Cache-Control": "no-cache"
                ]
                respond(task, status: 206, localUrl: localUrl, headers: headers, data: data)
                return
            }

            // no Range header: send the whole file, one megabyte at a time
            let headers = [
                "Content-Type": mimeType,
                "Accept-Ranges": "bytes",
                "Content-Length": String(total),
                "Cache-Control": "no-cache"
            ]
            var alive = true
            DispatchQueue.main.sync {
                if task.stopped { alive = false; return }
                if let response = HTTPURLResponse(url: localUrl, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers) {
                    task.didReceive(response)
                } else {
                    alive = false
                }
            }
            if !alive { return }
            var offset = 0
            while offset < total {
                let chunk = (try? handle.read(upToCount: min(streamPiece, total - offset))) ?? Data()
                if chunk.isEmpty { break }
                DispatchQueue.main.sync {
                    if task.stopped { alive = false } else { task.didReceive(chunk) }
                }
                if !alive { return }
                offset += chunk.count
            }
            DispatchQueue.main.async {
                if !task.stopped { task.didFinish() }
            }
        }
    }

    private static func respond(_ task: WKURLSchemeTask, status: Int, localUrl: URL, headers: [String: String], data: Data) {
        DispatchQueue.main.async {
            if task.stopped { return }
            guard let response = HTTPURLResponse(url: localUrl, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers) else {
                task.didFailWithError(NSError(domain: NSURLErrorDomain, code: NSURLErrorBadServerResponse, userInfo: nil))
                return
            }
            task.didReceive(response)
            if !data.isEmpty { task.didReceive(data) }
            task.didFinish()
        }
    }

    private static func fail(_ task: WKURLSchemeTask) {
        DispatchQueue.main.async {
            if task.stopped { return }
            task.didFailWithError(NSError(domain: NSURLErrorDomain, code: NSURLErrorCannotOpenFile, userInfo: nil))
        }
    }
}
'''
open(path, 'w', encoding='utf-8').write(src)
print('asset handler patched')
