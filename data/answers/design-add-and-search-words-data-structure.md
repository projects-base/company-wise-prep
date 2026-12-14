**Short answer:** Store the words in a trie. `addWord` walks and creates nodes, and `search` branches into every child when it sees a `.`.

## Picture it

Words added: `bad`, `dad`, `mad`. Searching `b.d`:

```mermaid
flowchart TD
  root["root"] --> b["b"]
  root --> d["d"]
  root --> m["m"]
  b --> ba["a"]
  d --> da["a"]
  m --> ma["a"]
  ba --> bad["d (end)"]
  da --> dad["d (end)"]
  ma --> mad["d (end)"]
```

| Step | Char | Action |
|---|---|---|
| 1 | b | go to child `b` |
| 2 | . | try every child of `b`: only `a` exists |
| 3 | d | child `d` exists and is marked end, so true |

**The picture in one sentence:** a normal letter follows one edge, a dot tries all edges, and a word is found if any path ends on an end-marked node.

## Approach

- Brute force: keep a list of words and compare each to the pattern. That is O(N * L) per search.
- Better: a trie shares prefixes, so a plain search is O(L).
- For `.`, use DFS: at that position recurse into every child, return true on the first success.
- Mark word ends with a boolean, since `bad` can be a word while `ba` is not.

## Solution

```java
class WordDictionary {
    private static final class Node {
        final Node[] next = new Node[26];
        boolean end;
    }

    private final Node root = new Node();

    public void addWord(String word) {
        Node cur = root;
        for (char ch : word.toCharArray()) {
            int i = ch - 'a';
            if (cur.next[i] == null) {
                cur.next[i] = new Node();
            }
            cur = cur.next[i];
        }
        cur.end = true;
    }

    public boolean search(String word) {
        return search(word, 0, root);
    }

    private boolean search(String word, int pos, Node node) {
        if (pos == word.length()) {
            return node.end;
        }
        char ch = word.charAt(pos);
        if (ch != '.') {
            Node child = node.next[ch - 'a'];
            return child != null && search(word, pos + 1, child);
        }
        for (Node child : node.next) {
            if (child != null && search(word, pos + 1, child)) {
                return true;
            }
        }
        return false;
    }
}
```

## Complexity

- `addWord`: O(L) time, up to O(L) new nodes.
- `search`: O(L) with no dots. With dots, worst case O(26^d * L) for d dots, but the trie only has existing branches, so real cost is bounded by the number of nodes.
- Space O(total letters stored).

## Edge cases

- Searching a prefix of a word that is not itself a word: false, thanks to the `end` flag.
- A pattern that is all dots, like `...`: tries every path of length 3.
- Empty dictionary: every search is false.
- Pattern longer than any word: false once a child is missing.

## Variations

- Group words by length in a map, then compare only same-length words. Simple, but slower for large dictionaries.
- Thread safety: use a read-write lock, or build immutable snapshots.
