**Short answer:** Build a trie from the word list, then run one DFS from every cell, walking the trie at the same time. The DFS stops as soon as the current letters are not a prefix of any word. Words found are recorded and removed from the trie, so each is reported once and the search gets faster as it goes.

## Picture it

Board `[[o,a,a,n],[e,t,a,e],[i,h,k,r],[i,f,l,v]]`, words `oath, pea, eat, rain`.

```mermaid
flowchart LR
  root["root"] --> o["o"] --> oa["a"] --> oat["t"] --> oath["h: oath"]
  root --> p["p"] --> pe["e"] --> pea["a: pea"]
  root --> e["e"] --> ea["a"] --> eat["t: eat"]
  root --> r["r"] --> ra["a"] --> rai["i"] --> rain["n: rain"]
```

| Step | Start cell | Path walked | Result |
|---|---|---|---|
| 1 | (0,0) o | o, a (0,1), t (1,1), h (2,1) | found "oath" |
| 2 | (1,3) e | e, a (1,2), t (1,1) | found "eat" |
| 3 | (2,3) r | r, a (1,2), then no neighbour i | stop, "rain" not found |
| 4 | any cell | no p on the board | "pea" is never started |

**The picture in one sentence:** The trie tells the DFS when to give up, so it never explores a path that cannot become a word.

## Approach

**Brute force**
- Run Word Search I for each word: O(W * m * n * 4^L). With many words, that repeats the same work.

**Key insight**
- Words that share a prefix share the search. A trie lets one DFS look for all of them together.

**Optimal**
- Insert all words into a trie. Store the full word on its end node.
- DFS from each cell: if the letter has no child, stop. If the child holds a word, add it and clear it so it is found only once. Mark the cell visited while it is on the path, and restore it after.
- Optional pruning: remove a leaf from its parent when it has no children left.

## Solution

```java
import java.util.*;

class Solution {
    private static final class Node {
        final Node[] next = new Node[26];
        String word;
    }

    public List<String> findWords(char[][] board, String[] words) {
        Node root = new Node();
        for (String w : words) {
            Node cur = root;
            for (char ch : w.toCharArray()) {
                int i = ch - 'a';
                if (cur.next[i] == null) cur.next[i] = new Node();
                cur = cur.next[i];
            }
            cur.word = w;
        }
        List<String> found = new ArrayList<>();
        for (int r = 0; r < board.length; r++) {
            for (int c = 0; c < board[0].length; c++) {
                dfs(board, r, c, root, found);
            }
        }
        return found;
    }

    private void dfs(char[][] b, int r, int c, Node parent, List<String> found) {
        char ch = b[r][c];
        if (ch == '#') return;
        Node node = parent.next[ch - 'a'];
        if (node == null) return;

        if (node.word != null) {
            found.add(node.word);
            node.word = null;
        }
        b[r][c] = '#';
        if (r > 0) dfs(b, r - 1, c, node, found);
        if (c > 0) dfs(b, r, c - 1, node, found);
        if (r < b.length - 1) dfs(b, r + 1, c, node, found);
        if (c < b[0].length - 1) dfs(b, r, c + 1, node, found);
        b[r][c] = ch;

        if (isLeaf(node)) parent.next[ch - 'a'] = null;
    }

    private boolean isLeaf(Node n) {
        for (Node child : n.next) {
            if (child != null) return false;
        }
        return n.word == null;
    }
}
```

## Complexity

- **Time:** O(m * n * 4 * 3^(L-1)) in the worst case, where L is the longest word. In practice the trie prunes most of it.
- **Space:** O(total letters in all words) for the trie, plus O(L) for the recursion.
- The leaf removal makes later searches skip the dead branches.

## Edge cases

- The same word twice in the list: found once, because the word is cleared on the node.
- A word that can only be made by reusing a cell: not found, because of the `#` mark.
- A word longer than the number of cells: never completes.
- Words with a shared prefix, such as "oath" and "oat": both found in one walk.
- An empty board or empty word list: an empty result.
- Words are lowercase a to z, as the problem says. Use a map for the children otherwise.

## Variations

- **Word Search I:** one word, plain DFS, no trie.
- **Boggle (8 directions, scoring):** add the diagonal moves and sum the scores.
- **Add or remove words over time:** keep the trie and its counts, and skip the leaf-removal step.
