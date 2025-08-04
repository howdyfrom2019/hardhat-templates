import * as dotenv from "dotenv";
import hre, { upgrades } from "hardhat";

dotenv.config();

async function main() {
  const [owner] = await hre.ethers.getSigners();
  const contract = await hre.ethers.getContractFactory("Contract");

  const existingProxyAddress = process.env.PROXY_ADDRESS;
  let proxyAddress: string;
  console.log("owner address", owner.address);

  if (!existingProxyAddress) {
    console.log("No existing proxy found. Deploying new proxy...");
    const proxy = await upgrades.deployProxy(contract, [owner.address], {
      kind: "uups",
      initializer: "initialize",
      unsafeAllow: ["constructor", "state-variable-immutable"],
    });
    await proxy.waitForDeployment();
    proxyAddress = await proxy.getAddress();
    console.log("New proxy deployed to:", proxyAddress);
    console.log("Please add this address to your .env file as PROXY_ADDRESS");

    // Set Staking contract for new deployment
    console.log("\nSetting Staking contract...");
    const game = await hre.ethers.getContractAt("Contract", proxyAddress);
    await game.initialize(owner.address);
    console.log("Staking contract set successfully");
  } else {
    console.log("Upgrading existing proxy at:", existingProxyAddress);

    const upgradedProxy = await upgrades.upgradeProxy(
      existingProxyAddress,
      contract,
      {
        kind: "uups",
        unsafeAllow: ["constructor", "state-variable-immutable"],
      }
    );
    await upgradedProxy.waitForDeployment();
    proxyAddress = existingProxyAddress;

    console.log("Proxy upgraded successfully");
    console.log(
      "New implementation address:",
      await upgrades.erc1967.getImplementationAddress(existingProxyAddress)
    );
  }

  console.log("Owner:", owner.address);
  console.log("proxy address:", proxyAddress);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
