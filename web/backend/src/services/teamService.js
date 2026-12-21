'use strict';
function createTeamService(repo) {
  return { async getTeam() { return JSON.parse(await repo.readText('team.json')); } };
}
module.exports = { createTeamService };
