// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArcBadge {
    struct Badge {
        address owner;
        string name;
        string description;
        uint256 endorsements;
        uint256 mintedAt;
    }

    Badge[] public badges;
    mapping(address => uint256[]) public userBadges;
    mapping(uint256 => mapping(address => bool)) public hasEndorsed;

    event BadgeMinted(uint256 indexed id, address indexed owner, string name);
    event Endorsed(uint256 indexed id, address indexed endorser);

    function mint(string calldata name, string calldata description) external returns (uint256) {
        require(bytes(name).length > 0, "Name required");
        uint256 id = badges.length;
        badges.push(Badge(msg.sender, name, description, 0, block.timestamp));
        userBadges[msg.sender].push(id);
        emit BadgeMinted(id, msg.sender, name);
        return id;
    }

    function endorse(uint256 badgeId) external {
        require(badgeId < badges.length, "Badge not found");
        require(!hasEndorsed[badgeId][msg.sender], "Already endorsed");
        require(badges[badgeId].owner != msg.sender, "Cannot self-endorse");
        badges[badgeId].endorsements++;
        hasEndorsed[badgeId][msg.sender] = true;
        emit Endorsed(badgeId, msg.sender);
    }

    function getBadge(uint256 id) external view returns (address owner, string memory name, string memory description, uint256 endorsements, uint256 mintedAt) {
        require(id < badges.length, "Not found");
        Badge storage b = badges[id];
        return (b.owner, b.name, b.description, b.endorsements, b.mintedAt);
    }

    function getUserBadges(address user) external view returns (uint256[] memory) {
        return userBadges[user];
    }

    function total() external view returns (uint256) { return badges.length; }
}