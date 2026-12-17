import Foundation

public struct NFCISO7816APDU {
  public init(instructionClass: UInt8, instructionCode: UInt8, p1Parameter: UInt8, p2Parameter: UInt8,
              data: Data, expectedResponseLength: Int) {}
}
