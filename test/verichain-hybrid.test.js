const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("VeriChainCredentialHybrid — V1-compatible verification", function () {
  let hybrid;
  let owner, institution, holder, stranger;

  beforeEach(async function () {
    [owner, institution, holder, stranger] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("VeriChainCredentialHybrid");
    hybrid = await Factory.deploy(owner.address);
    await hybrid.waitForDeployment();
  });

  async function issue(signer = institution) {
    const tx = await hybrid.connect(signer).issueCredential(
      holder.address,
      "degree",
      "BSc Computer Science",
      "Completed the CS program",
      "ipfs://QmTestHybridCredential"
    );
    const receipt = await tx.wait();
    const event = receipt.logs
      .map((log) => hybrid.interface.parseLog(log))
      .find((parsed) => parsed && parsed.name === "CredentialIssued");
    return event.args.tokenId;
  }

  it("exposes the V1 verification surface", async function () {
    expect(await hybrid.isAuthorizedInstitution(institution.address)).to.equal(false);
    await hybrid.authorizeInstitution(institution.address);
    expect(await hybrid.isAuthorizedInstitution(institution.address)).to.equal(true);
    expect(await hybrid.owner()).to.equal(owner.address);
  });

  it("verifies a valid credential", async function () {
    await hybrid.authorizeInstitution(institution.address);
    const tokenId = await issue();
    const result = await hybrid.verifyCredential(tokenId);
    expect(result.isValid).to.equal(true);
    expect(result.issuer).to.equal(institution.address);
    expect(result.holder).to.equal(holder.address);
    expect(result.issuedAt).to.be.gt(0);
  });

  it("marks a revoked credential invalid", async function () {
    await hybrid.authorizeInstitution(institution.address);
    const tokenId = await issue();
    await expect(hybrid.connect(institution).revokeCredential(tokenId))
      .to.emit(hybrid, "CredentialRevoked");

    expect(await hybrid.revokedCredentials(tokenId)).to.equal(true);
    expect((await hybrid.verifyCredential(tokenId)).isValid).to.equal(false);
  });

  it("allows only the issuer or owner to revoke", async function () {
    await hybrid.authorizeInstitution(institution.address);
    const tokenId = await issue();
    await expect(hybrid.connect(stranger).revokeCredential(tokenId))
      .to.be.revertedWithCustomError(hybrid, "OnlyIssuerCanRevoke");
    await expect(hybrid.connect(owner).revokeCredential(tokenId)).to.not.be.reverted;
  });

  it("prevents double revocation and nonexistent tokens", async function () {
    await hybrid.authorizeInstitution(institution.address);
    const tokenId = await issue();
    await hybrid.connect(institution).revokeCredential(tokenId);
    await expect(hybrid.connect(institution).revokeCredential(tokenId))
      .to.be.revertedWithCustomError(hybrid, "CredentialAlreadyRevoked");
    await expect(hybrid.revokeCredential(999))
      .to.be.revertedWithCustomError(hybrid, "CredentialNotFound");
  });

  it("invalidates credentials when the issuer loses authorization", async function () {
    await hybrid.authorizeInstitution(institution.address);
    const tokenId = await issue();
    expect((await hybrid.verifyCredential(tokenId)).isValid).to.equal(true);
    await hybrid.revokeInstitution(institution.address);
    expect((await hybrid.verifyCredential(tokenId)).isValid).to.equal(false);
  });

  it("reports nonexistent tokens as invalid", async function () {
    const result = await hybrid.verifyCredential(999);
    expect(result.isValid).to.equal(false);
    expect(result.issuer).to.equal(ethers.ZeroAddress);
    expect(result.holder).to.equal(ethers.ZeroAddress);
    expect(result.issuedAt).to.equal(0);
  });
});
