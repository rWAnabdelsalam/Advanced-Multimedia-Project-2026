/// Text similarity from 0 to 1, computed exactly like Python's `difflib.SequenceMatcher(None, a, b).ratio()`
/// (the Ratcliff/Obershelp algorithm), so fuzzy name matching accepts the same names as the web version.
/// Python only drops "popular" characters for texts of 200+ characters; test names are far shorter.
enum SequenceMatcher {
    static func ratio(_ a: String, _ b: String) -> Double {
        let a = Array(a), b = Array(b)
        guard !a.isEmpty || !b.isEmpty else { return 1 }
        return 2 * Double(matchingCharacters(a, b)) / Double(a.count + b.count)
    }

    /// Total size of the matching blocks.
    private static func matchingCharacters(_ a: [Character], _ b: [Character]) -> Int {
        var positionsInB: [Character: [Int]] = [:]
        for (j, char) in b.enumerated() { positionsInB[char, default: []].append(j) }

        var total = 0
        var queue = [(0, a.count, 0, b.count)]
        while let (aLow, aHigh, bLow, bHigh) = queue.popLast() {
            let (i, j, size) = longestMatch(a, positionsInB, aLow, aHigh, bLow, bHigh)
            guard size > 0 else { continue }
            total += size
            if aLow < i && bLow < j { queue.append((aLow, i, bLow, j)) }
            if i + size < aHigh && j + size < bHigh { queue.append((i + size, aHigh, j + size, bHigh)) }
        }
        return total
    }

    /// Longest common block in a[aLow..<aHigh] and b[bLow..<bHigh]; ties go to the earliest in a, then in b.
    private static func longestMatch(
        _ a: [Character], _ positionsInB: [Character: [Int]],
        _ aLow: Int, _ aHigh: Int, _ bLow: Int, _ bHigh: Int
    ) -> (Int, Int, Int) {
        var best = (i: aLow, j: bLow, size: 0)
        var lengths: [Int: Int] = [:]
        for i in aLow..<aHigh {
            var newLengths: [Int: Int] = [:]
            for j in positionsInB[a[i]] ?? [] {
                if j < bLow { continue }
                if j >= bHigh { break }
                let length = (lengths[j - 1] ?? 0) + 1
                newLengths[j] = length
                if length > best.size { best = (i - length + 1, j - length + 1, length) }
            }
            lengths = newLengths
        }
        return best
    }
}
