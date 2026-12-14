**Short answer:** Walk the menu tree depth-first and keep the names on the current path in a list. At the target (or at every leaf for all paths) copy the list, and remove the name on the way back up.

## Picture it

The statement is title-only, so assume: a tree of categories and items, and the task is "return the path to a given item" (a second version returns the path of every item).

```mermaid
flowchart TD
  menu["Menu"] --> pizza["Pizza"]
  menu --> drinks["Drinks"]
  pizza --> margherita["Margherita"]
  pizza --> pepperoni["Pepperoni"]
  drinks --> cola["Cola"]
```

Searching for `Cola`:

| Step | Node entered | Path list | Found? |
|---|---|---|---|
| 1 | Menu | Menu | no |
| 2 | Pizza | Menu, Pizza | no |
| 3 | Margherita | Menu, Pizza, Margherita | no, leaf, back out |
| 4 | Pepperoni | Menu, Pizza, Pepperoni | no, leaf, back out |
| 5 | back to Menu, then Drinks | Menu, Drinks | no |
| 6 | Cola | Menu, Drinks, Cola | yes, return |

**The picture in one sentence:** the path list grows going down and shrinks coming back up, so at any moment it is the route from the root to the node you are on.

## Approach

- **Clarify:** are names unique? Is it one path or all of them? Can an item sit under two categories?
- **Backtracking DFS:** add the node, recurse into children, remove the node if the target was not below it.
- **Return value:** `boolean found` lets the recursion stop at the first hit without scanning the rest.
- **All paths:** at a leaf, join the list into a string such as `Menu > Pizza > Margherita` and add it to the result.
- **Deep menus:** menus are shallow (depth under 10), so recursion is fine. Mention an explicit stack for arbitrary trees.

## Solution

```java
import java.util.ArrayList;
import java.util.List;

class MenuPaths {
    record Node(String name, List<Node> children) {
        boolean isItem() {
            return children.isEmpty();
        }
    }

    /** Path from the root to the first item called target, or an empty list. */
    List<String> pathTo(Node root, String target) {
        List<String> path = new ArrayList<>();
        return find(root, target, path) ? path : List.of();
    }

    private boolean find(Node node, String target, List<String> path) {
        path.add(node.name());
        if (node.isItem() && node.name().equals(target)) return true;
        for (Node child : node.children()) {
            if (find(child, target, path)) return true;
        }
        path.remove(path.size() - 1);
        return false;
    }

    /** Every item with its full path, such as "Menu > Pizza > Margherita". */
    List<String> allItemPaths(Node root) {
        List<String> out = new ArrayList<>();
        collect(root, new ArrayList<>(), out);
        return out;
    }

    private void collect(Node node, List<String> path, List<String> out) {
        path.add(node.name());
        if (node.isItem()) {
            out.add(String.join(" > ", path));
        } else {
            for (Node child : node.children()) collect(child, path, out);
        }
        path.remove(path.size() - 1);
    }
}
```

## Complexity

- **Time:** O(n) nodes visited. Building each path string in `allItemPaths` adds O(depth) per item.
- **Space:** O(depth) for the path list and the recursion stack, plus the output.

## Edge cases

- **Target missing:** returns an empty list, never a half-built path (the `remove` on the way out guarantees it).
- **Target is a category, not an item:** the code only matches items. Drop `isItem()` from the match if categories count.
- **Duplicate names:** returns the first in child order. To return all, collect instead of returning `true`.
- **Empty menu (a root with no children):** the root is treated as an item, so ask whether that is possible.

## Variations

- **Parent pointers:** if nodes know their parent, walk up from the item and reverse. O(depth) after finding it.
- **Many lookups:** build a `Map<String, Node>` once, with parent links, so each lookup is O(depth).
