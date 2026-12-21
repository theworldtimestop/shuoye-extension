// Convert the Make Me a Hanzi matches paths into per-stroke component numbers.
// No glyphs, pronunciations, definitions or game-specific lists are required.
import {readFileSync,writeFileSync} from "node:fs";
const map={};
for(const line of readFileSync(process.argv[2],"utf8").trim().split("\n")){
    const {character,matches}=JSON.parse(line);
    const keys=[];
    const groups=matches.map(path=>{
        if(!path?.length)return "0";
        const key=path.join(".");
        if(!keys.includes(key))keys.push(key);
        // One digit for the top-level part, one for the innermost part.
        return String.fromCharCode(65+8*path[0]+keys.indexOf(key));
    });
    if(keys.length>7)throw Error("Unexpected decomposition: "+character);
    if(keys.length>1)map[character]=groups.join("");
}
if(Object.keys(map).length<9000)throw Error("Incomplete dictionary.txt");
const header="// Derived from Make Me a Hanzi dictionary.txt (Unihan, CJKlib), LGPL-3.0-or-later.\n// Modified "+new Date().toISOString().slice(0,10)+": retain only per-stroke component membership. See LGPL.txt.\n";
const entries=Object.entries(map).map(([ch,parts])=>JSON.stringify(ch)+":"+JSON.stringify(parts));
writeFileSync(new URL("./components.js",import.meta.url),header+"export const parts={\n"+entries.join(",\n")+"\n};\n");
console.log("Component layouts:",entries.length);
