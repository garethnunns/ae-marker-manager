// Lists After Effects' windows whose title is the one given, newest first,
// a line each: its window number, width and height (closed ones can linger
// in the list, older). For screenshots.mjs,
// which captures them with screencapture -l.
import CoreGraphics

let title = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : ""
let list = CGWindowListCopyWindowInfo([.optionAll], kCGNullWindowID) as? [[String: Any]] ?? []
var found: [(Int, Int, Int)] = []
for w in list {
  let owner = w["kCGWindowOwnerName"] as? String ?? ""
  let name = w["kCGWindowName"] as? String ?? ""
  if owner.contains("After Effects") && name == title {
    let b = w["kCGWindowBounds"] as? [String: Any] ?? [:]
    found.append((w["kCGWindowNumber"] as? Int ?? 0, b["Width"] as? Int ?? 0, b["Height"] as? Int ?? 0))
  }
}
for (n, wd, ht) in found.sorted(by: { $0.0 > $1.0 }) {
  print(n, wd, ht)
}
