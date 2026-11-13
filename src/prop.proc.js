const { parseArgs } = require('./utils.js')

function setDeep(target, path, value) {
  const parts = path.split('.')
  let obj = target
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i]
    if (typeof obj[k] !== 'object' || obj[k] === null) obj[k] = {}
    obj = obj[k]
  }
  obj[parts[parts.length - 1]] = value
}

module.exports = async function prop(node, args, ctx) {
  if (!node || node.type !== 'llm') {
    return node
  }

  const parsed = parseArgs(args)
  const vars = {}
  for (const key in parsed) {
    if (key === 'text') continue // parseArgs fallback marker
    setDeep(vars, key, parsed[key])
  }

  return {
    ...node,
    exec: async (payload, ctx2) => node.exec({ ...payload, ...vars }, ctx2)
  }
}