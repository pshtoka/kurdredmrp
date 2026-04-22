-- ==============================================
-- KURD REDM RP - WEBSITE API INTEGRATION
-- ==============================================
-- This script exposes a web API from the game server to the website.
-- Place the 'website_api' folder into your 'resources' and ensure it.

local maxPlayers = GetConvarInt("sv_maxclients", 128)

-- You can adjust these counts dynamically by looping through online players
-- based on your framework (VORP, RedEM, QBR, etc.)
local activeCops = 14
local activeMedics = 5
local activeGangs = 22
local totalJobs = 11
local serverStartTime = os.time()

SetHttpHandler(function(req, res)
    if req.path == '/stats' then
        -- We allow CORS so that the website can fetch the JSON safely from a browser
        res.writeHead(200, {
            ["Access-Control-Allow-Origin"] = "*",
            ["Content-Type"] = "application/json"
        })

        -- 1. Calculate Active Players
        local players = GetPlayers()
        local playerCount = #players

        -- 2. Calculate Active %
        local activePercent = math.floor((playerCount / maxPlayers) * 100)
        
        -- 3. Calculate Uptime
        local uptimeSeconds = os.difftime(os.time(), serverStartTime)
        local hours = math.floor(uptimeSeconds / 3600)
        local minutes = math.floor((uptimeSeconds % 3600) / 60)
        local uptimeStr = string.format("%dh %dm", hours, minutes)

        -- 4. Dynamic Logic (Example using pseudocode for VORP):
        -- local VORPcore = exports.vorp_core:GetCore()
        -- local copCount, medicCount, gangCount = 0, 0, 0
        -- for _, src in ipairs(players) do
        --     local user = VORPcore.getUser(src)
        --     if user then
        --         local job = user.getUsedCharacter.job
        --         if job == 'police' then copCount = copCount + 1 end
        --         if job == 'doctor' then medicCount = medicCount + 1 end
        --     end
        -- end
        -- activeCops = copCount
        
        -- 5. Prepare Data Model to send back to Kurd RedM RP website
        local data = {
            players = playerCount,
            maxPlayers = maxPlayers,
            cops = activeCops,
            medics = activeMedics,
            gangs = activeGangs,
            scripts = GetNumResources(),
            jobs = totalJobs,
            active = activePercent .. "%",
            uptime = uptimeStr
        }

        res.send(json.encode(data))
    end
end)

print("^2[Kurd Web API]^7 API Endpoint Listening on /website_api/stats")
