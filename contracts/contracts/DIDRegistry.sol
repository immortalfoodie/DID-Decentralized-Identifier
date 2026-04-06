// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DIDRegistry {
    mapping(bytes32 => address) private _didOwners;
    mapping(bytes32 => bytes32) private _didDocHashes;
    mapping(bytes32 => uint256) private _didUpdatedAt;

    event DIDRegistered(address indexed owner, string did, bytes32 docHash, uint256 timestamp);
    event DIDUpdated(address indexed owner, string did, bytes32 newDocHash, uint256 timestamp);
    event DIDTransferred(string did, address indexed from, address indexed to, uint256 timestamp);

    error DIDAlreadyRegistered(string did);
    error NotDIDOwner(string did, address caller);
    error DIDNotFound(string did);
    error InvalidNewOwner(address newOwner);

    modifier onlyDIDOwner(string calldata did) {
        bytes32 key = keccak256(bytes(did));
        address owner = _didOwners[key];

        if (owner == address(0)) {
            revert DIDNotFound(did);
        }

        if (owner != msg.sender) {
            revert NotDIDOwner(did, msg.sender);
        }

        _;
    }

    function registerDID(string calldata did, bytes32 docHash) external {
        bytes32 key = keccak256(bytes(did));
        if (_didOwners[key] != address(0)) {
            revert DIDAlreadyRegistered(did);
        }

        _didOwners[key] = msg.sender;
        _didDocHashes[key] = docHash;
        _didUpdatedAt[key] = block.timestamp;

        emit DIDRegistered(msg.sender, did, docHash, block.timestamp);
    }

    function updateDID(string calldata did, bytes32 newDocHash) external onlyDIDOwner(did) {
        bytes32 key = keccak256(bytes(did));
        _didDocHashes[key] = newDocHash;
        _didUpdatedAt[key] = block.timestamp;

        emit DIDUpdated(msg.sender, did, newDocHash, block.timestamp);
    }

    function resolveDID(
        string calldata did
    ) external view returns (bytes32 docHash, address owner, uint256 updatedAt) {
        bytes32 key = keccak256(bytes(did));
        return (_didDocHashes[key], _didOwners[key], _didUpdatedAt[key]);
    }

    function transferDID(string calldata did, address newOwner) external onlyDIDOwner(did) {
        if (newOwner == address(0)) {
            revert InvalidNewOwner(newOwner);
        }

        bytes32 key = keccak256(bytes(did));
        address oldOwner = _didOwners[key];

        _didOwners[key] = newOwner;
        _didUpdatedAt[key] = block.timestamp;

        emit DIDTransferred(did, oldOwner, newOwner, block.timestamp);
    }

    function isDIDOwner(string calldata did, address addr) external view returns (bool) {
        return _didOwners[keccak256(bytes(did))] == addr;
    }
}
