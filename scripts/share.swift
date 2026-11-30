// Makes the picture for when the store's page is shared: 1200 x 630, the
// pictures given side by side on the panel's dark grey, each scaled to the
// same height. swift scripts/share.swift out.png a.png b.png
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
let width = 1200, height = 630, margin = 40, gap = 32
let images = args.dropFirst(2).compactMap { path -> CGImage? in
  guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil) else { return nil }
  return CGImageSourceCreateImageAtIndex(src, 0, nil)
}
let ctx = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                    space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.setFillColor(CGColor(red: 0.11, green: 0.11, blue: 0.11, alpha: 1))
ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))
ctx.interpolationQuality = .high
var tall = CGFloat(height - 2 * margin)
var widths = images.map { CGFloat($0.width) * tall / CGFloat($0.height) }
let room = CGFloat(width - 2 * margin - gap * (images.count - 1))
let total = widths.reduce(0, +)
if total > room {
  tall *= room / total
  widths = widths.map { $0 * room / total }
}
var x = (CGFloat(width) - widths.reduce(0, +) - CGFloat(gap * (images.count - 1))) / 2
for (i, image) in images.enumerated() {
  ctx.draw(image, in: CGRect(x: x, y: (CGFloat(height) - tall) / 2, width: widths[i], height: tall))
  x += widths[i] + CGFloat(gap)
}
let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: args[1]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, ctx.makeImage()!, nil)
CGImageDestinationFinalize(dest)
