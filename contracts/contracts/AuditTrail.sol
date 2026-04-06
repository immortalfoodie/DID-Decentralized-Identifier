// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract AuditTrail {
    event AccessLogged(
        bytes32 indexed credentialIdHash,
        bytes32 indexed verifierDidHash,
        bytes32 indexed purposeHash,
        address caller,
        uint256 timestamp
    );

    event CredentialIssued(
        bytes32 indexed credentialIdHash,
        bytes32 indexed subjectDidHash,
        address indexed issuer,
        uint256 timestamp
    );

    event CredentialRevoked(
        bytes32 indexed credentialIdHash,
        bytes32 indexed issuerDidHash,
        address indexed issuer,
        uint256 timestamp
    );

    function logAccess(bytes32 credentialIdHash, bytes32 verifierDidHash, bytes32 purposeHash) external {
        emit AccessLogged(credentialIdHash, verifierDidHash, purposeHash, msg.sender, block.timestamp);
    }

    function logIssuance(bytes32 credentialIdHash, bytes32 subjectDidHash) external {
        emit CredentialIssued(credentialIdHash, subjectDidHash, msg.sender, block.timestamp);
    }

    function logRevocation(bytes32 credentialIdHash, bytes32 issuerDidHash) external {
        emit CredentialRevoked(credentialIdHash, issuerDidHash, msg.sender, block.timestamp);
    }
}
