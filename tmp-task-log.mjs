import fs from "fs";

const root = process.argv[2];
const sheetPath = `${root}/xl/worksheets/sheet1.xml`;
const stringsPath = `${root}/xl/sharedStrings.xml`;
const description =
  "إصلاح تعليق نافذة مراجعة الأسئلة المقالية على أول سؤال بعد فتح سؤال آخر، بحيث تظهر إجابة السؤال المختار فورًا.";

let strings = fs.readFileSync(stringsPath, "utf8");
if (!strings.includes(description)) {
  strings = strings.replace(
    /count="(\d+)" uniqueCount="(\d+)"/,
    (_match, count, unique) =>
      `count="${Number(count) + 1}" uniqueCount="${Number(unique) + 1}"`,
  );
  strings = strings.replace("</sst>", `<si><t>${description}</t></si></sst>`);
  fs.writeFileSync(stringsPath, strings);
}

const unique = Number(strings.match(/uniqueCount="(\d+)"/)?.[1] ?? 0);
const descIndex = unique - 1;
let sheet = fs.readFileSync(sheetPath, "utf8");
const footer = sheet.match(
  /<row r="(\d+)"[^>]*>(?:(?!<\/row>)[\s\S])*s="25"(?:(?!<\/row>)[\s\S])*<\/row>/,
);
if (!footer) {
  console.log("footer row not found");
  process.exit(1);
}
const oldRow = Number(footer[1]);
const nextRow = oldRow + 1;
const shifted = footer[0]
  .replace(new RegExp(`r="${oldRow}"`, "g"), `r="${nextRow}"`)
  .replace(new RegExp(`([A-E])${oldRow}`, "g"), `$1${nextRow}`);
const dataRow =
  `<row r="${oldRow}" ht="66" customHeight="1" spans="1:5">` +
  `<c r="A${oldRow}" s="7"><v>46371</v></c>` +
  `<c r="B${oldRow}" s="8" t="s"><v>8</v></c>` +
  `<c r="C${oldRow}" s="9" t="s"><v>${descIndex}</v></c>` +
  `<c r="D${oldRow}" s="10" t="s"><v>10</v></c>` +
  `<c r="E${oldRow}" s="11" t="s"><v>0</v></c>` +
  `</row>`;
sheet = sheet.replace(footer[0], `${dataRow}${shifted}`);
sheet = sheet.replace(
  new RegExp(`ref="A${oldRow}:E${oldRow}"`, "g"),
  `ref="A${nextRow}:E${nextRow}"`,
);
sheet = sheet.replace(
  /<autoFilter ref="A6:E(\d+)"/,
  `<autoFilter ref="A6:E${oldRow}"`,
);
sheet = sheet.replace(
  /<dimension ref="A1:E\d+"/,
  `<dimension ref="A1:E${nextRow}"`,
);
fs.writeFileSync(sheetPath, sheet);
console.log("inserted", oldRow, "desc", descIndex);
