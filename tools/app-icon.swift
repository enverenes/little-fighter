// Native app icon drawn from vector shapes. Run with a destination PNG path.
import CoreGraphics
import CoreText
import ImageIO
import UniformTypeIdentifiers
import Foundation
let size = 1024
let c = CGContext(data:nil,width:size,height:size,bitsPerComponent:8,bytesPerRow:0,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.noneSkipLast.rawValue)!
let gold = CGColor(red:0.91,green:0.74,blue:0.47,alpha:1)
c.setFillColor(CGColor(red:0.055,green:0.087,blue:0.12,alpha:1));c.fill(CGRect(x:0,y:0,width:size,height:size))
let plate = CGPath(roundedRect:CGRect(x:155,y:155,width:714,height:714),cornerWidth:100,cornerHeight:100,transform:nil)
c.addPath(plate);c.setFillColor(CGColor(red:0.11,green:0.16,blue:0.19,alpha:1));c.fillPath()
c.addPath(plate);c.setStrokeColor(gold.copy(alpha:0.45)!);c.setLineWidth(6);c.strokePath()
c.move(to:CGPoint(x:262,y:228));c.addLine(to:CGPoint(x:737,y:755));c.addLine(to:CGPoint(x:798,y:813));c.addLine(to:CGPoint(x:764,y:709));c.addLine(to:CGPoint(x:310,y:215));c.closePath();c.setFillColor(gold);c.fillPath()
let font = CTFontCreateWithName("HelveticaNeue-Bold" as CFString,340,nil)
let text = NSAttributedString(string:"LF",attributes:[NSAttributedString.Key(kCTFontAttributeName as String):font,NSAttributedString.Key(kCTForegroundColorAttributeName as String):CGColor(gray:0.95,alpha:1),NSAttributedString.Key(kCTKernAttributeName as String):-23])
c.textPosition=CGPoint(x:290,y:385);CTLineDraw(CTLineCreateWithAttributedString(text),c)
let image = c.makeImage()!
let destination = CGImageDestinationCreateWithURL(URL(fileURLWithPath:CommandLine.arguments[1]) as CFURL,UTType.png.identifier as CFString,1,nil)!
CGImageDestinationAddImage(destination,image,nil);CGImageDestinationFinalize(destination)
