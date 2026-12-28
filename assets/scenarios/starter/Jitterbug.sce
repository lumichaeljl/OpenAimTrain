Name=Jitterbug
PlayerCharacters=Player
BotCharacters=Target.bot
IsChallenge=true
Timelimit=60
PlayerProfile=Player
AddedBots=Target.bot
PlayerMaxLives=0
BotMaxLives=0
PlayerTeam=1
BotTeams=2
MapName=openaimtrain.map
MapScale=1
InvincibleBots=true
Timescale=1
BlockHealthbars=true
ScorePerDamage=1
ScorePerKill=0
ScorePerTime=0
ScoreMultAccuracy=false
GameTag=Tracking, Reactive
AuthorsTag=OpenAimTrain
BlockHitMarkers=false
BlockHitSounds=false
Description=A close target that changes direction without warning. React to it, do not guess.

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
MaxHealth=100
WeaponProfileNames=
MinRespawnDelay=0.000001
MaxRespawnDelay=0.000001
StepUpHeight=16
CameraOffset=X=0.000 Y=0.000 Z=0.000
MaxSpeed=560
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
MainBBHeight=150
MainBBRadius=34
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
MinLRTimeChange=0.18
MaxLRTimeChange=0.75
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
		Vector3 position 0.000000 345.000000 700.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
