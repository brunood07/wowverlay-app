-- WoWverlay Logger
-- O WoW desliga o /combatlog ao deslogar, trocar de personagem ou dar /reload.
-- Este addon religa automaticamente quando você entra em conteúdo instanciado
-- (ou sempre, se configurado com "/wol sempre").

local PREFIX = "|cfff58c1fWoWverlay:|r "
local LOG_TYPES = { party = true, raid = true, scenario = true }

local frame = CreateFrame("Frame")

local function db()
  WowOverlayLoggerDB = WowOverlayLoggerDB or { always = false }
  return WowOverlayLoggerDB
end

local function shouldLog()
  if db().always then return true end
  local inInstance, instanceType = IsInInstance()
  return inInstance and LOG_TYPES[instanceType] == true
end

local function ensureAdvancedLogging()
  -- O overlay atribui pets e lê vida dos alvos melhor com o log avançado.
  if GetCVar("advancedCombatLogging") ~= "1" then
    SetCVar("advancedCombatLogging", "1")
  end
end

local function update()
  ensureAdvancedLogging()
  if shouldLog() and not LoggingCombat() then
    LoggingCombat(true)
    print(PREFIX .. "combat log ligado.")
  end
end

frame:SetScript("OnEvent", function(_, event)
  -- IsInInstance() pode ainda não estar correto no exato momento do evento.
  C_Timer.After(1, update)
end)
frame:RegisterEvent("PLAYER_ENTERING_WORLD")
frame:RegisterEvent("ZONE_CHANGED_NEW_AREA")
frame:RegisterEvent("CHALLENGE_MODE_START")
frame:RegisterEvent("ENCOUNTER_START")

SLASH_WOWOVERLAYLOGGER1 = "/wol"
SlashCmdList.WOWOVERLAYLOGGER = function(msg)
  msg = strlower(strtrim(msg or ""))
  if msg == "sempre" or msg == "always" then
    db().always = not db().always
    print(PREFIX .. (db().always and "log ligado SEMPRE (também no mundo aberto)." or "log ligado só em dungeons, raides e cenários."))
    update()
  elseif msg == "on" then
    LoggingCombat(true)
    print(PREFIX .. "combat log ligado.")
  elseif msg == "off" then
    LoggingCombat(false)
    print(PREFIX .. "combat log desligado.")
  else
    print(PREFIX .. "combat log está " .. (LoggingCombat() and "|cff4ccb7dLIGADO|r" or "|cffff6b6bDESLIGADO|r") ..
      (db().always and " (modo: sempre)" or " (modo: instâncias)"))
    print(PREFIX .. "/wol sempre | /wol on | /wol off")
  end
end
