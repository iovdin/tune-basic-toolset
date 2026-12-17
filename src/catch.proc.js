module.exports = async function catchp(node, args, ctx) {
  if (!node) return
  //TODO for llm
  if (node.type !== "tool") throw Error(`catch processor expects 'tool' node got '${node.type}'`)
  return {
    ...node,
    exec: async (...args) => {
      try {
        return await node.exec.call(ctx, ...args)
      } catch (e) {
        return e.message
      }
    }
  }
}
