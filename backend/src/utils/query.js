// Treats user input as plain text, so characters such as ".*" have no special meaning.
export function containsText(text) {
  return { $regex: text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
}

// Runs a query and its count together and returns one page with its metadata.
export async function paginate(query, { page, limit }) {
  const [items, total] = await Promise.all([
    query
      .clone()
      .skip((page - 1) * limit)
      .limit(limit),
    query.model.countDocuments(query.getFilter()),
  ]);
  return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
