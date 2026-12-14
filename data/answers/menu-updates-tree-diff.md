**Short answer:** Give every menu node a stable id, then compare two versions of the tree top-down. At each node, index the children of both versions by id: ids only in the new tree are **added**, ids only in the old tree are **removed**, and ids in both are compared field by field and then recursed into. It is O(n + m) for trees of n and m nodes.

The question is only a title. Say your reading: a menu is a tree (menu, category, item) where each node has an id, a name, a price and children, and you must report what changed between two versions.

## Picture it

Old menu: Burgers have Classic (10) and Veggie (9). New menu: Burgers have Classic (11) and Spicy (12).

```mermaid
flowchart TD
    root["Menu: compare roots"] --> cat["Burgers: same id, recurse"]
    cat --> classic["Classic: in both, price 10 to 11"]
    cat --> veggie["Veggie: only in old"]
    cat --> spicy["Spicy: only in new"]
    classic --> c1["CHANGED price"]
    veggie --> r1["REMOVED"]
    spicy --> a1["ADDED"]
```

| Step | Node | Old | New | Result |
|---|---|---|---|---|
| 1 | Menu | present | present | Same id, go to children |
| 2 | Burgers | present | present | Same fields, go to children |
| 3 | Classic | 10 | 11 | CHANGED price |
| 4 | Veggie | present | missing | REMOVED (and its whole subtree) |
| 5 | Spicy | missing | present | ADDED (and its whole subtree) |

**The picture in one sentence:** matching children by id turns a tree comparison into small set comparisons at each level.

## Approach

- **Brute force:** flatten both trees and compare lists by position. One inserted item makes everything after it look changed.
- **Key insight:** position is not identity. Match by id, and only then compare fields.
- **Optimal:** recursive diff with a map of children per level. An added or removed node is reported once, with its subtree, not node by node.
- **Applying updates** is the mirror image: walk the same ids and add, remove or overwrite.

## Solution

```java
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

record MenuNode(String id, String name, long priceCents, List<MenuNode> children) {}

record Change(String type, String id, String detail) {}

class MenuDiff {
    public List<Change> diff(MenuNode oldNode, MenuNode newNode) {
        List<Change> changes = new ArrayList<>();
        compare(oldNode, newNode, changes);
        return changes;
    }

    private void compare(MenuNode oldNode, MenuNode newNode, List<Change> out) {
        if (!Objects.equals(oldNode.name(), newNode.name())) {
            out.add(new Change("CHANGED", newNode.id(), "name " + oldNode.name() + " -> " + newNode.name()));
        }
        if (oldNode.priceCents() != newNode.priceCents()) {
            out.add(new Change("CHANGED", newNode.id(), "price " + oldNode.priceCents() + " -> " + newNode.priceCents()));
        }
        Map<String, MenuNode> oldKids = byId(oldNode.children());
        Map<String, MenuNode> newKids = byId(newNode.children());
        for (var entry : oldKids.entrySet()) {
            MenuNode counterpart = newKids.get(entry.getKey());
            if (counterpart == null) out.add(new Change("REMOVED", entry.getKey(), entry.getValue().name()));
            else compare(entry.getValue(), counterpart, out);
        }
        for (var entry : newKids.entrySet()) {
            if (!oldKids.containsKey(entry.getKey())) out.add(new Change("ADDED", entry.getKey(), entry.getValue().name()));
        }
    }

    private Map<String, MenuNode> byId(List<MenuNode> nodes) {
        Map<String, MenuNode> map = new LinkedHashMap<>();
        for (MenuNode node : nodes) map.put(node.id(), node);
        return map;
    }
}
```

## Complexity

- **Time:** O(n + m). Each node is visited once, and map lookups are O(1) on average.
- **Space:** O(n + m) for the maps, plus O(h) recursion depth.

## Edge cases

- Roots with different ids: report remove plus add, or reject. Say which.
- A node that **moved** to another parent shows as REMOVED plus ADDED. To report a move, first index all ids in both trees, then compare the parent ids.
- Reordered children only: no change, because order is ignored. If order matters on the menu, compare the id sequence too.
- Duplicate ids under one parent: invalid input. Fail fast with an exception.
- Very deep tree: use an explicit stack.

## Variations

- Return a patch that can be applied to the old tree to get the new one.
- Hash each subtree (Merkle style) so unchanged subtrees are skipped in O(1).
