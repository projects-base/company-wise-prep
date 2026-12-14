**Short answer:** One pass over the 81 cells, keeping a "seen" set for each row, column and 3x3 box. If a digit is already in any of its three sets the board is invalid; the box index is `(r / 3) * 3 + c / 3`.

## Picture it

The nine boxes are numbered left to right, top to bottom:

```text
box 0 | box 1 | box 2
box 3 | box 4 | box 5
box 6 | box 7 | box 8
```

A trace on three cells where the digit 5 appears:

| Cell (r,c) | Digit | Row set | Column set | Box (r/3*3 + c/3) | Result |
|---|---|---|---|---|---|
| (0,0) | 5 | row 0 adds 5 | col 0 adds 5 | box 0 adds 5 | ok |
| (0,5) | 5 | row 0 already has 5 | - | - | invalid |
| (4,1) | 5 | row 4 adds 5 | col 1 adds 5 | box 3 adds 5 | ok |

**The picture in one sentence:** every digit may appear once per row, once per column and once per box, so check three sets per cell.

## Approach

- Brute force: for each filled cell, scan its row, column and box. That is about 27 checks per cell, still constant at 9x9.
- Better: keep a bitmask per row, column and box. Set bit `d` when placing digit `d`, and check it before.
- Only filled cells (not `'.'`) count. The board need not be solvable.

## Solution

```java
class Solution {
    public boolean isValidSudoku(char[][] board) {
        int[] rows = new int[9];
        int[] cols = new int[9];
        int[] boxes = new int[9];
        for (int r = 0; r < 9; r++) {
            for (int c = 0; c < 9; c++) {
                char ch = board[r][c];
                if (ch == '.') {
                    continue;
                }
                int bit = 1 << (ch - '1');
                int box = (r / 3) * 3 + c / 3;
                if ((rows[r] & bit) != 0 || (cols[c] & bit) != 0 || (boxes[box] & bit) != 0) {
                    return false;
                }
                rows[r] |= bit;
                cols[c] |= bit;
                boxes[box] |= bit;
            }
        }
        return true;
    }
}
```

## Complexity

- Time O(81), which is O(1) for a fixed board size. For an N x N board it is O(N^2).
- Space O(N) for the three mask arrays.

## Edge cases

- Empty board (all dots) is valid.
- Duplicate in a box but not in any row or column: only the box mask catches it.
- A valid-looking board that cannot be solved is still "valid" here.

## Variations

- Solve Sudoku: same masks plus backtracking.
- Generalise to 16 x 16: use `sqrt(N)` for the box size.
