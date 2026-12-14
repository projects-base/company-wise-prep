**Short answer:** Backtracking, with three bitmask arrays (row, column, box) that say which digits are already used. At each step pick the empty cell with the fewest legal digits, try each one, and undo it if the rest of the board cannot be finished. Picking the tightest cell first cuts the search to a few thousand nodes on normal puzzles.

## Picture it

Take the first cell of the classic LeetCode board, row 0, column 2. Row 0 already has {5, 3, 7}, column 2 has {8}, and the top-left box has {3, 5, 6, 8, 9}. The union is {3, 5, 6, 7, 8, 9}, so the cell can be 1, 2 or 4.

| Step | Cell | Candidates | Action |
|---|---|---|---|
| 1 | (0,2) | {1, 2, 4} | place 1 (lowest bit), recurse |
| 2 | later cell | {} (none left) | return false |
| 3 | (0,2) | {2, 4} | undo 1 (clear 3 masks and the char), try 2 |
| 4 | (0,2) | {4} | 2 also fails later, try 4 |
| 5 | all cells | none empty | return true: row 0 ends as 534678912 |

```mermaid
flowchart TD
  start["solve(board)"] --> pick["Find the empty cell<br/>with the fewest candidates"]
  pick -->|"none empty"| done["return true"]
  pick -->|"a cell has 0 candidates"| dead["return false"]
  pick --> loop["Try each candidate digit"]
  loop --> place["Place digit<br/>set row, col, box bits"]
  place --> rec["solve(board)"]
  rec -->|"true"| done
  rec -->|"false"| undo["Undo digit<br/>clear bits, put dot back"]
  undo --> loop
  loop -->|"no digits left"| dead
```

**The picture in one sentence:** Choose the cell with the fewest options, place a digit, recurse, and undo on failure, so dead ends are found after a few moves.

## Approach

**Brute force**
- Try 1 to 9 in every empty cell in reading order and check the board each time.
- Worst case is 9^81 nodes, and a full validity check costs 27 operations per try.

**Key insight**
- Keep a 9-bit mask per row, column and box. A digit is legal when its bit is clear in all three masks.
- `~(row | col | box) & 0x1FF` is the set of legal digits in one operation.

**Optimal (for an interview)**
- Scan for the cell with the fewest legal digits (the MRV rule). A cell with zero is a dead end, so return false at once.
- Loop over the set bits of its mask. Place, recurse, undo.

## Solution

```java
class Solution {
    private final int[] row = new int[9];
    private final int[] col = new int[9];
    private final int[] box = new int[9];

    public void solveSudoku(char[][] board) {
        for (int r = 0; r < 9; r++) {
            for (int c = 0; c < 9; c++) {
                if (board[r][c] != '.') {
                    toggle(r, c, 1 << (board[r][c] - '1'));
                }
            }
        }
        solve(board);
    }

    private boolean solve(char[][] board) {
        int bestR = -1, bestC = -1, bestMask = 0, bestCount = 10;
        for (int r = 0; r < 9; r++) {
            for (int c = 0; c < 9; c++) {
                if (board[r][c] != '.') continue;
                int mask = ~(row[r] | col[c] | box[(r / 3) * 3 + c / 3]) & 0x1FF;
                int count = Integer.bitCount(mask);
                if (count == 0) return false;
                if (count < bestCount) {
                    bestCount = count;
                    bestR = r;
                    bestC = c;
                    bestMask = mask;
                }
            }
        }
        if (bestR < 0) return true;

        for (int m = bestMask; m != 0; m &= m - 1) {
            int bit = m & -m;
            board[bestR][bestC] = (char) ('1' + Integer.numberOfTrailingZeros(bit));
            toggle(bestR, bestC, bit);
            if (solve(board)) return true;
            toggle(bestR, bestC, bit);
            board[bestR][bestC] = '.';
        }
        return false;
    }

    private void toggle(int r, int c, int bit) {
        row[r] ^= bit;
        col[c] ^= bit;
        box[(r / 3) * 3 + c / 3] ^= bit;
    }
}
```

- `toggle` uses XOR, so the same call places and removes a digit.
- The board is changed in place, as LeetCode asks.

## Complexity

- **Time:** exponential in theory (at most 9^k for k empty cells). With the bitmasks and the fewest-candidates rule, normal puzzles take a few thousand nodes.
- **Each node** scans 81 cells, so it costs O(81).
- **Space:** O(k) recursion depth, plus 27 ints for the masks.

## Edge cases

- A board that is already full: no empty cell is found, so it returns true at once.
- A cell with one candidate is filled first, which acts like constraint propagation.
- LeetCode guarantees one solution. For an unsolvable board, `solve` returns false and the board is restored.
- To check input first, a duplicate in a row, column or box shows up as a bit that is already set.

## Variations

- **Count all solutions:** do not return true, increment a counter and keep going.
- **Larger boards (16x16):** use `long` masks. The same code works.
- **Dancing Links:** exact cover, faster still, rarely expected in an interview.
