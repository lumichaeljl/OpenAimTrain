Name=Round Robin
PlayerCharacters=Player
BotCharacters=Target.bot
IsChallenge=true
Timelimit=60
PlayerProfile=Player
AddedBots=Target.bot;Target.bot;Target.bot;Target.bot
PlayerMaxLives=0
BotMaxLives=0;0;0;0
PlayerTeam=1
BotTeams=2;2;2;2
MapName=openaimtrain.map
MapScale=1
InvincibleBots=false
Timescale=1
BlockHealthbars=false
ScorePerDamage=0
ScorePerKill=1
ScorePerTime=0
ScoreMultAccuracy=false
GameTag=Target Switching
AuthorsTag=OpenAimTrain
BlockHitMarkers=false
BlockHitSounds=false
Description=Four drifting targets that take a moment to burn down. Finish one, then snap to the next.

[Bot Profile]
Name=Target
DodgeProfileNames=Move
CharacterProfile=Target
NoDodging=false

[Character Profile]
Name=Player
MaxHealth=100
WeaponProfileNames=Gun;;;;;;;
MinRespawnDelay=0.000001
MaxRespawnDelay=0.000001
StepUpHeight=16
CameraOffset=X=0.000 Y=0.000 Z=0.000
MaxSpeed=0
Acceleration=9000
Friction=8
BrakingFrictionFactor=1
BrakingDeceleration=2048
JumpVelocity=0
Gravity=0
AirControl=1
AerialFriction=0
AirJumpCount=0
AirJumpVelocity=0
MainBBType=Cylindrical
MainBBHeight=120
MainBBRadius=20
MainBBHasHead=false
MainBBHeadRadius=10
MainBBHeadOffset=0
AbilityProfileNames=;;;
BackSpeedMult=1
ForwardSpeedBias=1
BlockedSpawnRadius=0
BounceOffWalls=false
HealthRegenPerSec=0
HealthRegenDelay=0
VerticalSpawnOffset=0
TerminalVelocity=0
SpawnXOffset=0
SpawnYOffset=0

[Character Profile]
Name=Target
MaxHealth=45
WeaponProfileNames=
MinRespawnDelay=0.000001
MaxRespawnDelay=0.000001
StepUpHeight=16
CameraOffset=X=0.000 Y=0.000 Z=0.000
MaxSpeed=180
Acceleration=2000
Friction=8
BrakingFrictionFactor=1
BrakingDeceleration=2048
JumpVelocity=0
Gravity=0
AirControl=1
AerialFriction=0
AirJumpCount=0
AirJumpVelocity=0
MainBBType=Spheroid
MainBBHeight=76
MainBBRadius=38
MainBBHasHead=false
MainBBHeadRadius=10
MainBBHeadOffset=0
AbilityProfileNames=;;;
BackSpeedMult=1
ForwardSpeedBias=1
BlockedSpawnRadius=0
BounceOffWalls=false
HealthRegenPerSec=0
HealthRegenDelay=0
VerticalSpawnOffset=0
TerminalVelocity=0
SpawnXOffset=0
SpawnYOffset=0

[Dodge Profile]
Name=Move
MaxTargetDistance=100000
MinTargetDistance=0
ToggleLeftRight=true
ToggleForwardBack=false
MinLRTimeChange=0.5
MaxLRTimeChange=1.5
MinFBTimeChange=0.5
MaxFBTimeChange=1
DamageReactionChangesDirection=false
DamageReactionChanceToIgnore=0
DamageReactionMinimumDelay=0.1
DamageReactionMaximumDelay=0.2
DamageReactionCooldown=1
DamageReactionThreshold=1
DamageReactionResetTimer=0.5
JumpFrequency=0
MinJumpTime=0.3
MaxJumpTime=0.6
LeftStrafeTimeMult=1
RightStrafeTimeMult=1
StrafeSwapMinPause=0
StrafeSwapMaxPause=0
BlockedMovementReactionMin=0.05
BlockedMovementReactionMax=0.1

[Weapon Profile]
Name=Gun
Type=Hitscan
ShotsPerClick=1
DamagePerShot=1
TimeBetweenShots=0.01
Category=FullyAuto
MaxHitscanRange=100000
HeadshotCapable=false
HeadshotMultiplier=1
MagazineMax=0
AmmoPerShot=1
ReloadTimeFromEmpty=0.6
ReloadTimeFromPartial=0.6
AmmoReloadedOnKill=0
CancelReloadOnKill=true

[Map Data]
reflex map version 8
global
	entity
		type WorldSpawn
	brush
		vertices
			-850.000000 0.000000 1100.000000
			850.000000 0.000000 1100.000000
			850.000000 0.000000 -200.000000
			-850.000000 0.000000 -200.000000
			-850.000000 -16.000000 1100.000000
			850.000000 -16.000000 1100.000000
			850.000000 -16.000000 -200.000000
			-850.000000 -16.000000 -200.000000
		faces
			0.000000 0.000000 1.000000 1.000000 0.000000 0 1 2 3 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 6 5 4 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 2 1 5 6 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 0 3 7 4 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 3 2 6 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 1 0 4 5 0x00000000 
	brush
		vertices
			-850.000000 916.000000 1100.000000
			850.000000 916.000000 1100.000000
			850.000000 916.000000 -200.000000
			-850.000000 916.000000 -200.000000
			-850.000000 900.000000 1100.000000
			850.000000 900.000000 1100.000000
			850.000000 900.000000 -200.000000
			-850.000000 900.000000 -200.000000
		faces
			0.000000 0.000000 1.000000 1.000000 0.000000 0 1 2 3 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 6 5 4 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 2 1 5 6 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 0 3 7 4 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 3 2 6 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 1 0 4 5 0x00000000 
	brush
		vertices
			-850.000000 900.000000 1116.000000
			850.000000 900.000000 1116.000000
			850.000000 900.000000 1100.000000
			-850.000000 900.000000 1100.000000
			-850.000000 0.000000 1116.000000
			850.000000 0.000000 1116.000000
			850.000000 0.000000 1100.000000
			-850.000000 0.000000 1100.000000
		faces
			0.000000 0.000000 1.000000 1.000000 0.000000 0 1 2 3 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 6 5 4 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 2 1 5 6 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 0 3 7 4 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 3 2 6 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 1 0 4 5 0x00000000 
	brush
		vertices
			-850.000000 900.000000 -200.000000
			850.000000 900.000000 -200.000000
			850.000000 900.000000 -216.000000
			-850.000000 900.000000 -216.000000
			-850.000000 0.000000 -200.000000
			850.000000 0.000000 -200.000000
			850.000000 0.000000 -216.000000
			-850.000000 0.000000 -216.000000
		faces
			0.000000 0.000000 1.000000 1.000000 0.000000 0 1 2 3 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 6 5 4 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 2 1 5 6 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 0 3 7 4 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 3 2 6 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 1 0 4 5 0x00000000 
	brush
		vertices
			-866.000000 900.000000 1100.000000
			-850.000000 900.000000 1100.000000
			-850.000000 900.000000 -200.000000
			-866.000000 900.000000 -200.000000
			-866.000000 0.000000 1100.000000
			-850.000000 0.000000 1100.000000
			-850.000000 0.000000 -200.000000
			-866.000000 0.000000 -200.000000
		faces
			0.000000 0.000000 1.000000 1.000000 0.000000 0 1 2 3 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 6 5 4 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 2 1 5 6 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 0 3 7 4 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 3 2 6 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 1 0 4 5 0x00000000 
	brush
		vertices
			850.000000 900.000000 1100.000000
			866.000000 900.000000 1100.000000
			866.000000 900.000000 -200.000000
			850.000000 900.000000 -200.000000
			850.000000 0.000000 1100.000000
			866.000000 0.000000 1100.000000
			866.000000 0.000000 -200.000000
			850.000000 0.000000 -200.000000
		faces
			0.000000 0.000000 1.000000 1.000000 0.000000 0 1 2 3 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 6 5 4 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 2 1 5 6 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 0 3 7 4 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 3 2 6 7 0x00000000 
			0.000000 0.000000 1.000000 1.000000 0.000000 1 0 4 5 0x00000000 
	entity
		type PlayerSpawn
		Vector3 position 0.000000 390.000000 0.000000
		Vector3 angles 0.000000 0.000000 0.000000
		Bool8 teamB 0
	entity
		type PlayerSpawn
		Vector3 position -600.000000 220.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -600.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -600.000000 620.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -400.000000 220.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -400.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -400.000000 620.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -200.000000 220.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -200.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -200.000000 620.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 0.000000 220.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 0.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 0.000000 620.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 200.000000 220.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 200.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 200.000000 620.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 400.000000 220.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 400.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 400.000000 620.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 600.000000 220.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 600.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 600.000000 620.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
