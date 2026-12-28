Name=Pinpoint
PlayerCharacters=Player
BotCharacters=Target.bot
IsChallenge=true
Timelimit=60
PlayerProfile=Player
AddedBots=Target.bot;Target.bot;Target.bot
PlayerMaxLives=0
BotMaxLives=0;0;0
PlayerTeam=1
BotTeams=2;2;2
MapName=openaimtrain.map
MapScale=1
InvincibleBots=false
Timescale=1
BlockHealthbars=true
ScorePerDamage=0
ScorePerKill=1
ScorePerTime=0
ScoreMultAccuracy=true
GameTag=Clicking, Precision
AuthorsTag=OpenAimTrain
BlockHitMarkers=false
BlockHitSounds=false
Description=Small targets packed close together. Accuracy multiplies your score, so take the extra moment.

[Bot Profile]
Name=Target
DodgeProfileNames=
CharacterProfile=Target
NoDodging=true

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
MainBBType=Spheroid
MainBBHeight=18
MainBBRadius=9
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

[Weapon Profile]
Name=Gun
Type=Hitscan
ShotsPerClick=1
DamagePerShot=100
TimeBetweenShots=0.05
Category=SemiAuto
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
		Vector3 position -210.000000 300.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -210.000000 360.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -210.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -210.000000 480.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -210.000000 540.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -210.000000 600.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -150.000000 300.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -150.000000 360.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -150.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -150.000000 480.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -150.000000 540.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -150.000000 600.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -90.000000 300.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -90.000000 360.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -90.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -90.000000 480.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -90.000000 540.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -90.000000 600.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -30.000000 300.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -30.000000 360.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -30.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -30.000000 480.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -30.000000 540.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position -30.000000 600.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 30.000000 300.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 30.000000 360.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 30.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 30.000000 480.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 30.000000 540.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 30.000000 600.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 90.000000 300.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 90.000000 360.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 90.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 90.000000 480.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 90.000000 540.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 90.000000 600.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 150.000000 300.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 150.000000 360.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 150.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 150.000000 480.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 150.000000 540.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 150.000000 600.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 210.000000 300.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 210.000000 360.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 210.000000 420.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 210.000000 480.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 210.000000 540.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
	entity
		type PlayerSpawn
		Vector3 position 210.000000 600.000000 1000.000000
		Vector3 angles 180.000000 0.000000 0.000000
		Bool8 teamA 0
