**Short answer:** Write the tree in preorder (node, left, right) and write an explicit `null` marker for every missing child. That one string describes the shape exactly, so reading the tokens back in the same order rebuilds the tree with a simple recursion. It is O(n) time and space for both directions.

## Picture it

```mermaid
flowchart TD
    n1(("1")) --> n2(("2"))
    n1 --> n3(("3"))
    n3 --> n4(("4"))
    n3 --> n5(("5"))
```

Serialized: `1,2,null,null,3,4,null,null,5,null,null`

| Step | Token read | Action |
|---|---|---|
| 1 | 1 | Make node 1, then build its left child |
| 2 | 2 | Make node 2, build its left child |
| 3 | null | Left of 2 is empty, return |
| 4 | null | Right of 2 is empty, return. Node 2 is done, so it becomes the left of 1 |
| 5 | 3 | Right of 1 is node 3, build its left child |
| 6 | 4, null, null | Node 4 is a leaf |
| 7 | 5, null, null | Node 5 is a leaf. Node 3 is done |

**The picture in one sentence:** the null markers tell the reader exactly when each subtree ends, so the token order alone is enough to rebuild the tree.

## Approach

- **Brute force idea:** store two traversals (inorder and preorder). It works for unique values only, and it is twice the data.
- **Key insight:** preorder plus null markers is a complete description, even with duplicate values.
- **Optimal:** DFS to write, and a shared iterator over the tokens to read.
- **Alternative:** level order (BFS) with null markers, which is how LeetCode prints trees. It avoids deep recursion.

## Solution

```java
import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Queue;

class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode(int val) { this.val = val; }
}

public class Codec {
    private static final String NULL = "null";
    private static final String SEP = ",";

    public String serialize(TreeNode root) {
        StringBuilder sb = new StringBuilder();
        write(root, sb);
        return sb.toString();
    }

    private void write(TreeNode node, StringBuilder sb) {
        if (!sb.isEmpty()) sb.append(SEP);
        if (node == null) {
            sb.append(NULL);
            return;
        }
        sb.append(node.val);
        write(node.left, sb);
        write(node.right, sb);
    }

    public TreeNode deserialize(String data) {
        Queue<String> tokens = new ArrayDeque<>(Arrays.asList(data.split(SEP)));
        return read(tokens);
    }

    private TreeNode read(Queue<String> tokens) {
        String token = tokens.poll();
        if (token == null || token.equals(NULL)) return null;
        TreeNode node = new TreeNode(Integer.parseInt(token));
        node.left = read(tokens);
        node.right = read(tokens);
        return node;
    }
}
```

## Complexity

- **Time:** O(n) each way. Every node and every null slot is written and read once.
- **Space:** O(n) for the string and the token queue, plus O(h) recursion depth for a tree of height h.

## Edge cases

- Empty tree: serializes to `null`, and reads back as `null`.
- Single node: `5,null,null`.
- Negative values and multi-digit values: the comma separator makes them safe.
- Skewed tree with 100,000 nodes: recursion depth can overflow the stack. Use the BFS version, or an explicit stack.
- Duplicate values: no problem, because the shape comes from the null markers and not from the values.

## Variations

- BST only: preorder without null markers is enough, since the BST rule tells where each subtree ends. That makes the string shorter.
- Compact encoding for large trees: write a binary format (4 bytes per value, 1 bit per null) instead of text.
- N-ary tree: write the child count after each value.
