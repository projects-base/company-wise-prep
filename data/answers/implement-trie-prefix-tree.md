**Short answer:** A trie stores words as paths of characters, with up to 26 children per node and a flag for "a word ends here". `insert`, `search` and `startsWith` each walk one node per character, so each is O(word length).

## Picture it

Words `app`, `apple` and `apt`:

```mermaid
flowchart TD
  root(("root")) -->|"a"| n1(("a"))
  n1 -->|"p"| n2(("ap"))
  n2 -->|"p"| n3(("app, end"))
  n2 -->|"t"| n6(("apt, end"))
  n3 -->|"l"| n4(("appl"))
  n4 -->|"e"| n5(("apple, end"))
```

| Call | Walk | Result |
|---|---|---|
| `search("app")` | a, p, p, lands on an end node | true |
| `search("appl")` | a, p, p, l, node is not an end | false |
| `startsWith("ap")` | a, p, node exists | true |
| `search("apx")` | a, p, no child x | false |

**The picture in one sentence:** words that share a prefix share the same path, and `search` and `startsWith` differ only in whether the last node must be marked as an end.

## Approach

- **Brute force:** a `HashSet<String>` answers `search` in O(L) but `startsWith` has to scan every word, O(N × L).
- **Key insight:** put the characters on the edges, so every prefix is a node and a prefix check is a walk.
- **Node shape:** `Node[26]` is fast for lowercase letters. Use `HashMap<Character, Node>` for a larger alphabet, at the cost of memory per entry.
- **Shared helper:** `walk(prefix)` returns the last node or `null`. Both queries reuse it.

## Solution

```java
class Trie {
    private static final class Node {
        final Node[] next = new Node[26];
        boolean end;
    }

    private final Node root = new Node();

    public void insert(String word) {
        Node node = root;
        for (int i = 0; i < word.length(); i++) {
            int c = word.charAt(i) - 'a';
            if (node.next[c] == null) node.next[c] = new Node();
            node = node.next[c];
        }
        node.end = true;
    }

    public boolean search(String word) {
        Node node = walk(word);
        return node != null && node.end;
    }

    public boolean startsWith(String prefix) {
        return walk(prefix) != null;
    }

    private Node walk(String s) {
        Node node = root;
        for (int i = 0; i < s.length() && node != null; i++) {
            node = node.next[s.charAt(i) - 'a'];
        }
        return node;
    }
}
```

## Complexity

- **Time:** O(L) for each of the three operations, where L is the word length.
- **Space:** O(total characters inserted × 26) for the arrays in the worst case.

## Edge cases

- **Empty string:** `startsWith("")` is true, `search("")` is false unless the empty word was inserted. The code gives exactly that.
- **Prefix versus word:** `app` inserted but `apple` not: `search("apple")` is false.
- **Duplicates:** inserting the same word twice is harmless.
- **Non-lowercase input:** the 26-array breaks. Switch to a map or validate the input.

## Variations

- **Word count per prefix:** add an `int pass` counter on each node (autocomplete ranking).
- **Delete a word:** unmark `end`, and prune nodes with no children on the way back.
- **Autocomplete:** walk to the prefix node, then DFS to collect words (this is the restaurant search box on a delivery app).
