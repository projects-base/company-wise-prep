**Short answer:** Evaluate left to right with a stack of signed numbers and a "pending operator". `+` and `-` push the number (negated for `-`), while `*` and `/` combine it with the top of the stack at once. On `(`, recurse to get the value of the bracket, and on `)` return the sum of the stack.

## Picture it

Input `2*(3+4)-5`. Each call to `expr` has its own stack, and the recursion handles the brackets.

| Step | Char | Pending op | Stack (this level) | What happens |
|---|---|---|---|---|
| 1 | `2` | `+` | | number is 2 |
| 2 | `*` | `+` | [2] | push 2, op becomes `*` |
| 3 | `(` | `*` | [2] | recurse; inner level computes 3 + 4 = 7 |
| 4 | `-` | `*` | [2] | apply `*` with 7: pop 2, push 14. op becomes `-` |
| 5 | `5` (end) | `-` | [14] | push -5 |
| 6 | | | [14, -5] | sum = 9 |

```mermaid
flowchart TD
  top["expr level 0<br/>2 * ( ... ) - 5"] -->|"on open bracket"| inner["expr level 1<br/>3 + 4"]
  inner -->|"returns 7 at close bracket"| top
  top --> result["stack [14, -5] sums to 9"]
```

**The picture in one sentence:** Multiplication and division are done as soon as they are met, so the stack only ever holds terms to add, and a bracket is just a number that comes from a recursive call.

## Approach

**Brute force**
- Convert to postfix with the shunting-yard algorithm, then evaluate. Correct, but two passes and two stacks.

**Key insight**
- Precedence needs only one rule: `*` and `/` bind to the term before them. Resolve them immediately, and leave `+` and `-` for the final sum.
- A bracket is a sub-expression with the same rules, so recursion handles it.

**Optimal**
- One pass over the string, one shared index `i`, one recursive function.
- Division truncates toward zero. Java's `/` does exactly that.

## Solution

```java
class Solution {
    private int i;

    public int calculate(String s) {
        i = 0;
        return expr(s);
    }

    private int expr(String s) {
        Deque<Integer> stack = new ArrayDeque<>();
        char op = '+';
        int num = 0;
        while (i < s.length()) {
            char c = s.charAt(i++);
            if (Character.isDigit(c)) {
                num = num * 10 + (c - '0');
            } else if (c == '(') {
                num = expr(s);
            }
            boolean isSymbol = !Character.isDigit(c) && c != ' ' && c != '(';
            if (isSymbol || i == s.length()) {
                switch (op) {
                    case '+' -> stack.push(num);
                    case '-' -> stack.push(-num);
                    case '*' -> stack.push(stack.pop() * num);
                    case '/' -> stack.push(stack.pop() / num);
                    default -> throw new IllegalStateException("bad operator " + op);
                }
                op = c;
                num = 0;
                if (c == ')') break;
            }
        }
        int sum = 0;
        for (int v : stack) sum += v;
        return sum;
    }
}
```

- A recursive call returns after it has consumed its `)`, so the outer loop continues with the next character.
- LeetCode says the result fits in 32-bit `int`. Use `long` if you are not sure.

## Complexity

- **Time:** O(n). Each character is read once.
- **Space:** O(n) for the stacks and the recursion, in the worst case of deeply nested brackets.

## Edge cases

- Spaces anywhere: skipped by the `c != ' '` test.
- Numbers with several digits, such as `12*3`.
- Brackets around the whole expression, or around a single number, such as `(5)`.
- `7/2*3` is `(7/2)*3 = 9`, since operators of the same level go left to right.
- `-` before a bracket, such as `10-(2+3)`: the bracket value is pushed negated.
- A unary minus at the start (`-5`) is not in this problem. Calculator I allows it.

## Variations

- **Calculator I** (`+`, `-`, brackets) and **II** (`+ - * /`, no brackets): this solution contains both.
- **Add `^`:** a higher level of precedence, so it needs another function or the shunting-yard method.
