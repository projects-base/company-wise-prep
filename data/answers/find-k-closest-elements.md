**Short answer:** The answer is a window of `k` consecutive elements in the sorted array, so binary search the window's start. Compare the two ends of a candidate window against `x`; it is O(log(n-k) + k).

## Picture it

Array `[1, 2, 3, 4, 5]`, `k = 4`, `x = 3`. The start can only be 0 or 1, so `lo = 0`, `hi = n - k = 1`.

| lo | hi | mid | x - arr[mid] | arr[mid+k] - x | Decision |
|---|---|---|---|---|---|
| 0 | 1 | 0 | 3 - 1 = 2 | 5 - 3 = 2 | not greater, so `hi = mid = 0` |
| 0 | 0 | - | - | - | stop, start = 0, window `[1,2,3,4]` |

The tie goes to the smaller element, as the problem requires.

**The picture in one sentence:** slide a fixed-size window along the sorted array and keep the one whose far ends are closest to `x`.

## Approach

- Brute force: sort by `|a - x|` then by value, take `k`. That is O(n log n).
- Two pointers: shrink from both ends until `k` remain. That is O(n - k), simple and fine.
- Optimal: binary search the left edge `mid` of the window `[mid, mid + k)`. If `x - arr[mid] > arr[mid + k] - x`, the right element is strictly closer, so move right (`lo = mid + 1`). Otherwise move left (`hi = mid`).

## Solution

```java
import java.util.ArrayList;
import java.util.List;

class Solution {
    public List<Integer> findClosestElements(int[] arr, int k, int x) {
        int lo = 0;
        int hi = arr.length - k;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (x - arr[mid] > arr[mid + k] - x) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        List<Integer> result = new ArrayList<>(k);
        for (int i = lo; i < lo + k; i++) {
            result.add(arr[i]);
        }
        return result;
    }
}
```

## Complexity

- Time O(log(n - k) + k): the search, then copying `k` items.
- Space O(1) beyond the output.

## Edge cases

- `x` below the first or above the last element: the window sticks to that end.
- `k == n`: `hi = 0`, so the whole array returns.
- Ties: the strict `>` keeps the smaller element.
- Duplicates: the comparison still works because the array is sorted.
