// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ChainBet {
    struct Bet {
        address challenger;
        address opponent;
        string claim;
        uint256 stake;
        address judge;
        address winner;
        bool resolved;
        uint256 createdAt;
    }

    Bet[] public bets;
    mapping(address => uint256[]) private myBets;

    function challenge(address opponent, string calldata claim, address judge) external payable returns (uint256) {
        require(msg.value > 0, "Stake required");
        require(opponent != msg.sender, "Self bet");
        require(judge != msg.sender && judge != opponent, "Invalid judge");
        uint256 id = bets.length;
        bets.push(Bet(msg.sender, opponent, claim, msg.value, judge, address(0), false, block.timestamp));
        myBets[msg.sender].push(id);
        myBets[opponent].push(id);
        return id;
    }

    function accept(uint256 id) external payable {
        Bet storage b = bets[id];
        require(b.opponent == msg.sender, "Not opponent");
        require(!b.resolved, "Resolved");
        require(msg.value == b.stake, "Wrong stake");
    }

    function resolve(uint256 id, address winner) external {
        Bet storage b = bets[id];
        require(b.judge == msg.sender, "Not judge");
        require(!b.resolved, "Resolved");
        require(winner == b.challenger || winner == b.opponent, "Invalid winner");
        b.resolved = true;
        b.winner = winner;
        payable(winner).transfer(b.stake * 2);
    }

    function getBet(uint256 id) external view returns (Bet memory) { return bets[id]; }
    function getMyBets() external view returns (uint256[] memory) { return myBets[msg.sender]; }
    function totalBets() external view returns (uint256) { return bets.length; }
}
