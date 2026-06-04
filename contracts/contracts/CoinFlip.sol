// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract CoinFlip {
    struct Flip {
        address player;
        bool guess;
        bool result;
        bool won;
        uint256 amount;
        uint256 createdAt;
    }

    Flip[] public flips;
    uint256 public houseBalance;
    mapping(address => uint256) public winnings;
    mapping(address => uint256) public losses;

    function deposit() external payable { houseBalance += msg.value; }

    function flip(bool guess) external payable returns (uint256) {
        require(msg.value > 0, "Bet required");
        require(houseBalance >= msg.value, "House can't cover");
        bool result = uint256(keccak256(abi.encodePacked(block.timestamp, block.prevrandao, msg.sender, flips.length))) % 2 == 1;
        bool won = (guess == result);
        uint256 id = flips.length;
        flips.push(Flip(msg.sender, guess, result, won, msg.value, block.timestamp));
        if (won) {
            winnings[msg.sender] += msg.value;
            houseBalance -= msg.value;
            payable(msg.sender).transfer(msg.value * 2);
        } else {
            losses[msg.sender] += msg.value;
            houseBalance += msg.value;
        }
        return id;
    }

    function getFlip(uint256 id) external view returns (Flip memory) { return flips[id]; }
    function totalFlips() external view returns (uint256) { return flips.length; }
}
