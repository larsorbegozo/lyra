// Turns the sprite sheets of the restore screen's art (tooling/sync-art/source/, Lars, 15 December 2026) into the files
// the app shows (assets/sync/): an animated WebP per sheet, and its rest frame (`<name>-still.png`) for reduce motion.
// Every frame is scaled up by whole pixels with no smoothing, so the pixel art stays crisp on the phone instead of
// being blurred by the image view's own scaling. Sheets run left to right and top to bottom at 12 fps.
//
// Run from the repo root (needs img2webp: brew install webp):  swift tooling/sync-art/build.swift
import AppKit
import Foundation

struct Sheet { let name: String; let columns: Int; let rows: Int; let scale: Int }

let sheets = [
  Sheet(name: "reading", columns: 8, rows: 6, scale: 4),
  Sheet(name: "happy", columns: 8, rows: 6, scale: 4),
  Sheet(name: "sleepy", columns: 8, rows: 6, scale: 4),
  Sheet(name: "cloud", columns: 8, rows: 6, scale: 4),
  Sheet(name: "spinner", columns: 8, rows: 6, scale: 4),
  Sheet(name: "book", columns: 8, rows: 6, scale: 4),
  Sheet(name: "fire", columns: 8, rows: 6, scale: 4),
  // As wide as the screen: twice is enough at a phone's width.
  Sheet(name: "stars", columns: 8, rows: 12, scale: 2),
]
let frameMs = 83 // 12 fps

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let source = root.appendingPathComponent("tooling/sync-art/source")
let out = root.appendingPathComponent("assets/sync")
let scratch = FileManager.default.temporaryDirectory.appendingPathComponent("sync-art")
try? FileManager.default.removeItem(at: scratch)
try FileManager.default.createDirectory(at: scratch, withIntermediateDirectories: true)
try FileManager.default.createDirectory(at: out.appendingPathComponent("still"), withIntermediateDirectories: true)

func writePNG(_ image: CGImage, to url: URL) throws {
  let data = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])!
  try data.write(to: url)
}

/// One cell of the sheet, `scale` times bigger, every source pixel a solid block.
func frame(_ sheet: CGImage, x: Int, y: Int, width: Int, height: Int, scale: Int) -> CGImage {
  let cell = sheet.cropping(to: CGRect(x: x, y: y, width: width, height: height))!
  let context = CGContext(
    data: nil, width: width * scale, height: height * scale, bitsPerComponent: 8, bytesPerRow: 0,
    space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  context.interpolationQuality = .none
  context.draw(cell, in: CGRect(x: 0, y: 0, width: width * scale, height: height * scale))
  return context.makeImage()!
}

for sheet in sheets {
  let url = source.appendingPathComponent("\(sheet.name)-sheet.png")
  guard let image = NSImage(contentsOf: url)?.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    fatalError("Cannot read \(url.path)")
  }
  let width = image.width / sheet.columns
  let height = image.height / sheet.rows
  var frames: [String] = []
  for row in 0..<sheet.rows {
    for column in 0..<sheet.columns {
      let scaled = frame(image, x: column * width, y: row * height, width: width, height: height, scale: sheet.scale)
      let file = scratch.appendingPathComponent("\(sheet.name)-\(frames.count).png")
      try writePNG(scaled, to: file)
      frames.append(file.path)
    }
  }
  let stillURL = source.appendingPathComponent("\(sheet.name)-still.png")
  guard let still = NSImage(contentsOf: stillURL)?.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    fatalError("Cannot read \(stillURL.path)")
  }
  try writePNG(
    frame(still, x: 0, y: 0, width: still.width, height: still.height, scale: sheet.scale),
    to: out.appendingPathComponent("still/\(sheet.name).png"))
  let webp = Process()
  webp.executableURL = URL(fileURLWithPath: "/usr/bin/env")
  webp.arguments = ["img2webp", "-loop", "0", "-lossless", "-d", "\(frameMs)"] + frames
    + ["-o", out.appendingPathComponent("\(sheet.name).webp").path]
  try webp.run()
  webp.waitUntilExit()
  guard webp.terminationStatus == 0 else { fatalError("img2webp failed for \(sheet.name)") }
  print("\(sheet.name): \(frames.count) frames, \(width * sheet.scale)×\(height * sheet.scale)")
}
