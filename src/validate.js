"use strict";
/* The part of JSON Schema that schema.js uses: type, properties, required, additionalProperties, enum, minimum, maximum, items, minItems, maxItems, anyOf.
   Returns [{ path, message }]. Nothing is guessed or converted: "80" is not a number, an unknown name is an error. */
const kindOf = v => v === null ? "null" : Array.isArray(v) ? "array" : typeof v;
function validate(schema, v, path = "", out = []) {
  const bad = message => { out.push({ path: path || "(input)", message }); return out; }, kind = kindOf(v);
  if (schema.anyOf) {
    const tries = schema.anyOf.map(s => validate(s, v, path, []));
    if (tries.some(t => !t.length)) return out;
    /* the errors of the branch of the same kind say more than "none fits" */
    const near = tries.filter((t, i) => [].concat(schema.anyOf[i].type || []).includes(kind)).sort((a, b) => a.length - b.length)[0];
    if (near) { out.push(...near); return out; }
    return bad(`expected ${schema.anyOf.map(s => s.enum ? s.enum.map(x => JSON.stringify(x)).join(" or ") : s.type).join(", or ")}`);
  }
  if (schema.type && ![].concat(schema.type).includes(kind)) return bad(`expected ${[].concat(schema.type).join(" or ")}, got ${kind}`);
  if (schema.enum && !schema.enum.includes(v)) return bad(`expected one of ${schema.enum.map(x => JSON.stringify(x)).join(", ")}`);
  if (kind === "number") {
    if (!Number.isFinite(v)) return bad("expected a finite number");
    if (schema.minimum !== undefined && v < schema.minimum || schema.maximum !== undefined && v > schema.maximum) return bad(`expected ${schema.minimum ?? "-∞"} to ${schema.maximum ?? "∞"}, got ${v}`);
  }
  if (kind === "array") {
    if (v.length < (schema.minItems ?? 0) || v.length > (schema.maxItems ?? Infinity)) return bad(`expected ${schema.minItems ?? 0} to ${schema.maxItems ?? "any number of"} items, got ${v.length}`);
    if (schema.items) v.forEach((x, i) => validate(schema.items, x, `${path}[${i}]`, out));
  }
  if (kind === "object" && schema.properties) {
    for (const k of schema.required || []) if (v[k] === undefined) out.push({ path: path ? path + "." + k : k, message: "is required" });
    for (const [k, x] of Object.entries(v)) {
      const p = path ? path + "." + k : k;
      if (x === undefined) continue;
      if (Object.prototype.hasOwnProperty.call(schema.properties, k)) validate(schema.properties[k], x, p, out);
      else if (schema.additionalProperties === false) out.push({ path: p, message: `unknown name; known here: ${Object.keys(schema.properties).join(", ")}` });
    }
  }
  return out;
}
module.exports = validate;
