// Compiles contracts/ArtRegistry.sol into artifacts/ArtRegistry.json (ABI + bytecode).
// Run:  npm run chain:compile
const fs = require("fs");
const path = require("path");
const solc = require("solc");

const contractPath = path.join(__dirname, "contracts", "ArtRegistry.sol");
const source = fs.readFileSync(contractPath, "utf8");

const input = {
  language: "Solidity",
  sources: { "ArtRegistry.sol": { content: source } },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: "paris", // widely supported by testnets and local chains
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (output.errors || []).filter((e) => e.severity === "error");
(output.errors || []).forEach((e) => console.log(e.formattedMessage));
if (errors.length) process.exit(1);

const compiled = output.contracts["ArtRegistry.sol"].ArtRegistry;
const outDir = path.join(__dirname, "artifacts");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "ArtRegistry.json"),
  JSON.stringify(
    { contractName: "ArtRegistry", abi: compiled.abi, bytecode: "0x" + compiled.evm.bytecode.object },
    null,
    2
  )
);
console.log("Compiled ArtRegistry -> blockchain/artifacts/ArtRegistry.json");
