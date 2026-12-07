/* Slice a full audio (or any) body into an HTTP range response.
   Inlined into sw.js at build time. Also used by the node tests. */
function rangeResponse(buffer, rangeHeader, contentType) {
  const size = buffer.byteLength;
  const type = contentType || "application/octet-stream";
  const base = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
  };
  const header = (rangeHeader || "").trim();
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match) {
    return new Response(buffer, {
      status: 200,
      headers: { ...base, "Content-Length": String(size) },
    });
  }
  if (match[1] === "" && match[2] === "") {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + size },
    });
  }
  let start;
  let end;
  if (match[1] === "") {
    const suffix = Number(match[2]);
    if (!Number.isFinite(suffix) || suffix <= 0) {
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": "bytes */" + size },
      });
    }
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Number(match[2]);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= size || end < start) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + size },
    });
  }
  end = Math.min(end, size - 1);
  const slice = buffer.slice(start, end + 1);
  return new Response(slice, {
    status: 206,
    statusText: "Partial Content",
    headers: {
      ...base,
      "Content-Length": String(slice.byteLength),
      "Content-Range": "bytes " + start + "-" + end + "/" + size,
    },
  });
}

var rangeRoot = typeof self !== "undefined" ? self : globalThis;
rangeRoot.rangeResponse = rangeResponse;
