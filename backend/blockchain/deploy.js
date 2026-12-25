// Deploys ArtRegistry to the network in BLOCKCHAIN_RPC_URL using BLOCKCHAIN_PRIVATE_KEY.
// Run:  npm run chain:deploy
// Then copy the printed address into BLOCKCHAIN_CONTRACT_ADDRESS in backend/.env
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const { ethers } = require("ethers");
const artifact = require("./artifacts/ArtRegistry.json");

async function main() {
  const { BLOCKCHAIN_RPC_URL, BLOCKCHAIN_PRIVATE_KEY } = process.env;
  if (!BLOCKCHAIN_RPC_URL || !BLOCKCHAIN_PRIVATE_KEY) {
    throw new Error("Set BLOCKCHAIN_RPC_URL and BLOCKCHAIN_PRIVATE_KEY in backend/.env first");
  }

  const provider = new ethers.JsonRpcProvider(BLOCKCHAIN_RPC_URL);
  const wallet = new ethers.Wallet(BLOCKCHAIN_PRIVATE_KEY, provider);
  const network = await provider.getNetwork();
  const balance = await provider.getBalance(wallet.address);

  console.log(`Network:  chainId ${network.chainId}`);
  console.log(`Deployer: ${wallet.address}`);
  console.log(`Balance:  ${ethers.formatEther(balance)}`);
  if (balance === 0n) throw new Error("Deployer wallet has no funds. Get free test tokens from a faucet first.");

  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);
  const contract = await factory.deploy();
  console.log(`Deploying... tx ${contract.deploymentTransaction().hash}`);
  await contract.waitForDeployment();

  console.log("\nArtRegistry deployed!");
  console.log(`BLOCKCHAIN_CONTRACT_ADDRESS=${await contract.getAddress()}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
