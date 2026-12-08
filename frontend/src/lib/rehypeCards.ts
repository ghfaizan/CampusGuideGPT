interface HastNode {
  type: string
  tagName?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
}

const isTag = (node: HastNode, pattern: RegExp) => node.type === "element" && pattern.test(node.tagName ?? "")

// h3 sections become cards
export function rehypeCards() {
  return (tree: HastNode) => {
    const out: HastNode[] = []
    let card: HastNode[] | null = null

    for (const node of tree.children ?? []) {
      if (isTag(node, /^h3$/)) {
        card = [node]
        out.push({ type: "element", tagName: "section", properties: { className: ["md-card"] }, children: card })
        continue
      }
      if (isTag(node, /^(h[12]|hr)$/)) {
        const endsCard = card !== null && node.tagName === "hr"
        card = null
        if (endsCard) continue
      }
      if (card) card.push(node)
      else out.push(node)
    }

    tree.children = out
  }
}
