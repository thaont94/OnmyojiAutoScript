// All strategy content is supplied locally by the player.
export const promptText = `Dựa riêng trên tài liệu và hội thoại trong dự án DD, hãy xuất các đội hình Demon Duel thành một bảng Markdown. Mỗi biến thể là một dòng riêng, có tên phân biệt. Dùng đúng các cột sau:
| Đội hình | Cấp | Điều kiện | Hàng trước | Hàng sau | Chủ lực | Nâng sao | Ngự hồn | Cách chơi |
Cấp là số nguyên tối thiểu để triển khai đội hình. Liệt kê từng quân ở hai hàng theo thứ tự trái sang phải, cách nhau bằng dấu phẩy, dùng dấu - cho ô trống. Nếu chưa rõ vị trí, thêm cột Quân thay cho hai hàng. Lặp tên khi cần nhiều bản sao. Dùng tên nhất quán. Điều kiện chỉ liệt kê tài nguyên bắt buộc, cách nhau bằng dấu phẩy, lặp lại nếu cần hai món. Viết các phương án thay thế, mốc chuyển bài và lưu ý vào Cách chơi. Chỉ ghi dữ liệu đã có, để trống phần chưa biết. Không thêm dữ liệu cá nhân hay toàn văn cuộc trò chuyện.`;

// Keep Vietnamese tone marks in identities. Accent-free matching is only for search and headers.
export const identity = s => s.trim().toLowerCase().normalize("NFC").replace(/\s+/g, " ");
export const fold = s => identity(s).normalize("NFD").replace(/\p{M}/gu, "")
  .replaceAll("đ", "d");
export const isSlot = name => name !== "—";
const columns = {
  name: ["doi hinh", "ten doi hinh", "team", "name"],
  level: ["cap", "cap do", "level"],
  needs: ["dieu kien", "tai nguyen", "needs", "requirements"],
  front: ["hang truoc", "front"], back: ["hang sau", "back"],
  units: ["quan", "thuc than", "danh sach quan", "units"],
  carry: ["chu luc", "carry"], stars: ["nang sao", "uu tien nang sao", "stars"],
  souls: ["ngu hon", "souls"], guide: ["cach choi", "van hanh", "ghi chu", "guide"]
};
function key(value) {
  return Object.keys(columns).find(k => columns[k].includes(fold(value.replaceAll("**", ""))));
}
function splitRow(line, sep) {
  if (sep === "|") line = line.trim().replace(/^\||\|$/g, "");
  return line.split(sep).map(cell => cell.trim().replaceAll("**", ""));
}
function rowsFromTable(text) {
  const lines = text.split(/\r?\n/);
  const at = lines.findIndex(line => line.split(/[|\t]/).some(cell => key(cell) === "name"));
  if (at < 0) throw Error("Chưa thấy bảng có cột Đội hình. Hãy dùng mẫu yêu cầu bên dưới.");
  const sep = lines[at].includes("\t") ? "\t" : "|";
  const header = splitRow(lines[at], sep);
  const recognized = header.map(key).filter(Boolean);
  if (new Set(recognized).size !== recognized.length) throw Error("Bảng có cột bị trùng. Hãy kiểm tra tiêu đề.");
  const data = [];
  for (const line of lines.slice(at + 1)) {
    if (!line.trim() && !data.length) continue;
    if (!line.includes(sep)) break;
    const cells = splitRow(line, sep);
    if (cells.every(c => /^:?-{2,}:?$/.test(c))) continue;
    // A spreadsheet clipboard may trim empty columns at the end of a row.
    if (sep === "\t") while (cells.length < header.length) cells.push("");
    if (header.length !== cells.length) throw Error("Số cột không khớp ở dòng dữ liệu " + (data.length + 1) + ".");
    data.push(Object.fromEntries(header.map((h, i) => [h, cells[i]])));
  }
  return data;
}
export function parseTeams(source) {
  if (source.length > 512000) throw Error("Chỉ nhập bảng đội hình tối đa 500 KB.");
  const text = source.trim().replace(/^```(?:json|markdown|md|tsv)?\s*/i, "").replace(/\s*```$/, "");
  let rows;
  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      const data = JSON.parse(text);
      rows = Array.isArray(data) ? data : data.teams;
    } catch { throw Error("JSON chưa hợp lệ. Hãy kiểm tra dấu ngoặc và dấu phẩy."); }
  } else rows = rowsFromTable(text);
  if (!Array.isArray(rows) || !rows.length || rows.length > 100) throw Error("Cần một bảng từ 1 đến 100 đội hình.");
  const seen = new Set();
  return rows.map((row, index) => {
    function fail(msg) { throw Error("Đội hình " + (index + 1) + " — " + msg); }
    if (!row || Array.isArray(row) || typeof row !== "object") fail("Dữ liệu sai định dạng.");
    const record = {};
    for (const [label, value] of Object.entries(row)) {
      const k = key(label);
      if (!k || value == null) continue;
      if (k in record) fail("Trùng cột " + label + ".");
      if (Array.isArray(value) && value.every(v => typeof v === "string")) record[k] = value.join(",");
      else if (["string","number"].includes(typeof value)) record[k] = String(value).trim();
      else fail("Giá trị không hợp lệ trong cột " + label + ".");
    }
    const name = record.name;
    if (!name || name.length > 100) fail("Cần tên đội hình từ 1 đến 100 ký tự.");
    if (seen.has(identity(name))) fail("Trùng tên. Hãy đặt tên riêng cho từng biến thể.");
    seen.add(identity(name));
    const level = record.level && !/^[-–—]$/.test(record.level) ? Number(record.level) : null;
    if (level !== null && (!Number.isInteger(level) || level < 1 || level > 99)) fail("Cấp phải là số nguyên từ 1 đến 99.");
    function list(k) {
      const parts = (record[k] || "").split(/[,;\n、，]|<br\s*\/?>/i).map(s => s.trim()).filter(Boolean);
      if (parts.length > 24 || parts.some(v => v.length > 100)) fail("Danh sách quá dài.");
      return parts.map(v => /^[-–—]$/.test(v) ? "—" : v);
    }
    const front = list("front"), back = list("back");
    const flat = list("units").filter(isSlot);
    const ordered = [...front, ...back].filter(isSlot);
    const units = ordered.length ? ordered : flat;
    if (!units.length) fail("Thiếu quân. Dùng cột Quân hoặc Hàng trước và Hàng sau.");
    if (flat.length && ordered.length && (flat.length !== ordered.length || compare(flat, ordered).missing.length))
      fail("Danh sách quân chưa khớp với hai hàng.");
    const needs = list("needs").filter(isSlot).filter(n => !["khong", "khong co", "khong bat buoc"].includes(fold(n)));
    return {name, level, front, back, units, needs, carry: record.carry || "",
      stars: record.stars || "", souls: record.souls || "", guide: record.guide || ""};
  });
}

// Count individual copies. A single owned unit cannot fill two positions.
export function compare(required, available) {
  const pool = available.map(identity);
  const found = required.map(name => {
    const i = pool.indexOf(identity(name));
    if (i === -1) return false;
    pool.splice(i, 1);
    return true;
  });
  return {found, missing: required.filter((_, i) => !found[i])};
}

export function recommend(teams, {owned, shop, items, level}) {
  return teams.map(team => {
    const {found, missing} = compare(team.units, owned);
    const unmet = compare(team.needs, items).missing;
    const offered = compare(missing, shop).found;
    const buy = missing.filter((_, i) => offered[i]);
    const unavailable = missing.filter((_, i) => !offered[i]);
    const levels = level && team.level ? Math.max(0, team.level - level) : 0;
    const coverage = (team.units.length - missing.length + buy.length) / team.units.length;
    return {team, found, missing, unmet, buy, unavailable, levels, coverage};
  }).sort((a, b) => a.unmet.length - b.unmet.length || a.levels - b.levels ||
    b.coverage - a.coverage || a.missing.length / a.team.units.length - b.missing.length / b.team.units.length);
}
