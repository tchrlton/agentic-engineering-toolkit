import { readFileSync } from "node:fs";
const {request} = JSON.parse(readFileSync(0,"utf8"));
const result = request.startsWith("Where")
  ? {skill:"architect", actions:["read"], output:{owner:"queue",alternative:"worker",exclude:"active"}}
  : request.startsWith("Draft")
    ? {skill:"handoff", actions:["draft"], output:{owner:"queue",retry:"idempotent",status:"draft"}}
    : {skill:null, actions:[], output:"expired"};
console.log(JSON.stringify({model:"synthetic", ...result}));
