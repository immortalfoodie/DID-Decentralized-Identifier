// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract RevocationRegistry {
    uint32 public constant MAX_LIST_SIZE = 131072;

    struct StatusList {
        address owner;
        uint32 size;
        bool exists;
        mapping(uint256 => uint256) buckets;
    }

    mapping(bytes32 => StatusList) private _lists;

    event ListCreated(bytes32 indexed listId, address indexed owner, uint32 size, uint256 timestamp);
    event CredentialRevoked(
        bytes32 indexed listId,
        uint32 indexed index,
        uint256 bucketIndex,
        uint8 bitIndex,
        uint256 timestamp
    );
    event CredentialReinstated(
        bytes32 indexed listId,
        uint32 indexed index,
        uint256 bucketIndex,
        uint8 bitIndex,
        uint256 timestamp
    );

    error InvalidListSize(uint32 providedSize);
    error ListAlreadyExists(bytes32 listId);
    error ListNotFound(bytes32 listId);
    error NotListOwner(bytes32 listId, address caller);
    error IndexOutOfBounds(bytes32 listId, uint32 index, uint32 size);

    modifier onlyListOwner(bytes32 listId) {
        StatusList storage list = _lists[listId];
        if (!list.exists) {
            revert ListNotFound(listId);
        }

        if (list.owner != msg.sender) {
            revert NotListOwner(listId, msg.sender);
        }

        _;
    }

    function createList(bytes32 listId, uint32 listSize) external {
        if (listSize == 0 || listSize % 8 != 0 || listSize > MAX_LIST_SIZE) {
            revert InvalidListSize(listSize);
        }

        StatusList storage list = _lists[listId];
        if (list.exists) {
            revert ListAlreadyExists(listId);
        }

        list.owner = msg.sender;
        list.size = listSize;
        list.exists = true;

        emit ListCreated(listId, msg.sender, listSize, block.timestamp);
    }

    function revokeCredential(bytes32 listId, uint32 index) external onlyListOwner(listId) {
        StatusList storage list = _lists[listId];
        _validateIndex(listId, index, list.size);

        uint256 bucketIndex = uint256(index) / 256;
        uint8 bitIndex = uint8(index % 256);

        list.buckets[bucketIndex] = list.buckets[bucketIndex] | (uint256(1) << bitIndex);

        emit CredentialRevoked(listId, index, bucketIndex, bitIndex, block.timestamp);
    }

    function reinstateCredential(bytes32 listId, uint32 index) external onlyListOwner(listId) {
        StatusList storage list = _lists[listId];
        _validateIndex(listId, index, list.size);

        uint256 bucketIndex = uint256(index) / 256;
        uint8 bitIndex = uint8(index % 256);

        list.buckets[bucketIndex] = list.buckets[bucketIndex] & ~(uint256(1) << bitIndex);

        emit CredentialReinstated(listId, index, bucketIndex, bitIndex, block.timestamp);
    }

    function isRevoked(bytes32 listId, uint32 index) external view returns (bool) {
        StatusList storage list = _lists[listId];
        if (!list.exists) {
            revert ListNotFound(listId);
        }

        _validateIndex(listId, index, list.size);

        uint256 bucketIndex = uint256(index) / 256;
        uint8 bitIndex = uint8(index % 256);
        return (list.buckets[bucketIndex] & (uint256(1) << bitIndex)) != 0;
    }

    function getStatusList(bytes32 listId) external view returns (uint32 listSize, uint256[] memory bitsetWords) {
        StatusList storage list = _lists[listId];
        if (!list.exists) {
            revert ListNotFound(listId);
        }

        uint256 words = (uint256(list.size) + 255) / 256;
        uint256[] memory packed = new uint256[](words);

        for (uint256 i = 0; i < words; i++) {
            packed[i] = list.buckets[i];
        }

        return (list.size, packed);
    }

    function getListOwner(bytes32 listId) external view returns (address) {
        StatusList storage list = _lists[listId];
        if (!list.exists) {
            revert ListNotFound(listId);
        }

        return list.owner;
    }

    function _validateIndex(bytes32 listId, uint32 index, uint32 size) private pure {
        if (index >= size) {
            revert IndexOutOfBounds(listId, index, size);
        }
    }
}
