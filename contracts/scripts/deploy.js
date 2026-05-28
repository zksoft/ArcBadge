const hre = require("hardhat");

async function main() {
  const Contract = await hre.ethers.getContractFactory("ArcBadge");
  const contract = await Contract.deploy();
  await contract.waitForDeployment();
  const addr = await contract.getAddress();
  console.log("ArcBadge deployed to:", addr);
}

main().catch(e => { console.error(e); process.exit(1); });
