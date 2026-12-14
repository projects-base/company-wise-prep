**Short answer:** This is "next permutation" on the digits. Scan from the right for the first digit that is smaller than its right neighbour (the pivot). Swap it with the smallest larger digit on its right, then reverse the suffix so it is as small as possible. If no pivot exists, or the result does not fit in a 32-bit int, return -1.

## Picture it

Example: `n = 12443322`. Expected: `13222344`.

| Step | Digits | What happens |
|---|---|---|
| Start | 1 2 4 4 3 3 2 2 | Look from the right for a rise |
| Find pivot | 1 **2** 4 4 3 3 2 2 | 2 < 4, so the pivot is index 1. Everything right of it is non-increasing |
| Find swap digit | 1 2 4 4 3 **3** 2 2 | Rightmost digit bigger than 2 is the 3 at index 5 |
| Swap | 1 3 4 4 3 2 2 2 | The prefix `1 3` is now bigger than before |
| Reverse suffix | 1 3 **2 2 2 3 4 4** | The suffix was descending. Reversed, it is the smallest arrangement |

**The picture in one sentence:** change the rightmost digit that can be made bigger, by the smallest amount possible, then make everything after it as small as possible.

## Approach

- **Brute force:** generate all permutations of the digits, keep the smallest one above `n`. O(d!) for d digits.
- **Key insight:** a suffix that is non-increasing is already the largest arrangement of its digits, so the answer must change a digit before it.
- **Optimal:** pivot, swap, reverse. It is O(d) and d is at most 10.

## Solution

```java
class Solution {
    public int nextGreaterElement(int n) {
        char[] d = Integer.toString(n).toCharArray();
        int pivot = d.length - 2;
        while (pivot >= 0 && d[pivot] >= d[pivot + 1]) pivot--;
        if (pivot < 0) return -1;

        int swap = d.length - 1;
        while (d[swap] <= d[pivot]) swap--;
        char tmp = d[pivot];
        d[pivot] = d[swap];
        d[swap] = tmp;

        for (int i = pivot + 1, j = d.length - 1; i < j; i++, j--) {
            tmp = d[i];
            d[i] = d[j];
            d[j] = tmp;
        }
        long result = Long.parseLong(new String(d));
        return result > Integer.MAX_VALUE ? -1 : (int) result;
    }
}
```

## Complexity

- **Time:** O(d), where d is the number of digits (at most 10).
- **Space:** O(d) for the char array.

## Edge cases

- Digits already descending (`54321`, `21`): no pivot, return -1.
- All digits equal (`111`): `>=` skips them, return -1.
- Single digit: return -1.
- Overflow: `1999999999` becomes `9199999999`, which is above `2147483647`, so return -1. Parse as `long` before comparing.
- Zeros: `1020` becomes `1200`. The reverse keeps leading zeros of the suffix correct.

## Variations

- Previous smaller element: flip the comparisons.
- Next permutation of an array: the same three steps.
