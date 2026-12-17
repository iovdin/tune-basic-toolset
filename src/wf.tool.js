module.exports = async function writeFile({ filename, text }, ctx) {
  try {
    let res = await ctx.write(filename, text)
    if (!res) {
      return 'nothing is written'
    }
    if (typeof(res) !== 'boolean') {
      return res;
    }
    if (!text) {
      return "written empty string"
    }
    return `written ${text.length} bytes/chars`;
  } catch (e) {
    return `Failed to write file:\n${e.message}`
  }
};
