/** 课程关联标识在题库和题面中都不属于公开知识点。 */
export function practiceTags(tags?: string[] | null) {
  return [...new Set((tags ?? []).map((tag) => tag.trim()).filter((tag) => tag && !/^training:/i.test(tag)))]
}
