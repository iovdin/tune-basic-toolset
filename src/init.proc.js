module.exports = async function init(node, args, ctx) {
  if (node) {
    return node;
  }
  const content = (args || "").trim();
  
  // include file
  if (content.indexOf("@") === 0) {
    return  ctx.resolve(content.replace(/^@{1,2}/, "")) 
  }
  
  return {
    type: "text", 
    name: "not_found",
    read: async () => content 
  }
} 
