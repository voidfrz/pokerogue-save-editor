/*
 * pokerogue-online-editor.js
 * Live Save Editor & Mod GUI for pokerogue.net
 *
 * Architecture (see README for the why):
 *   - Primary: talks to the SAME server endpoints the game uses
 *     (https://api.pokerogue.net) with your own session cookie.
 *   - Secondary: if the live Phaser 4 BattleScene can be located, pushes
 *     edits into scene.gameData and calls the game's own saveAll().
 *
 * Nothing here touches localStorage; the server save is the source of truth.
 *
 * Paste into the DevTools console on https://pokerogue.net (type "allow pasting"
 * first if Chrome blocks it), or install as a userscript.
 *
 * Build:  node build.mjs   (injects PG_DATA, writes .min.js)
 */
(function () {
  "use strict";

  var PG_DATA={"species":{"1":"Bulbasaur","2":"Ivysaur","3":"Venusaur","4":"Charmander","5":"Charmeleon","6":"Charizard","7":"Squirtle","8":"Wartortle","9":"Blastoise","10":"Caterpie","11":"Metapod","12":"Butterfree","13":"Weedle","14":"Kakuna","15":"Beedrill","16":"Pidgey","17":"Pidgeotto","18":"Pidgeot","19":"Rattata","20":"Raticate","21":"Spearow","22":"Fearow","23":"Ekans","24":"Arbok","25":"Pikachu","26":"Raichu","27":"Sandshrew","28":"Sandslash","29":"Nidoran F","30":"Nidorina","31":"Nidoqueen","32":"Nidoran M","33":"Nidorino","34":"Nidoking","35":"Clefairy","36":"Clefable","37":"Vulpix","38":"Ninetales","39":"Jigglypuff","40":"Wigglytuff","41":"Zubat","42":"Golbat","43":"Oddish","44":"Gloom","45":"Vileplume","46":"Paras","47":"Parasect","48":"Venonat","49":"Venomoth","50":"Diglett","51":"Dugtrio","52":"Meowth","53":"Persian","54":"Psyduck","55":"Golduck","56":"Mankey","57":"Primeape","58":"Growlithe","59":"Arcanine","60":"Poliwag","61":"Poliwhirl","62":"Poliwrath","63":"Abra","64":"Kadabra","65":"Alakazam","66":"Machop","67":"Machoke","68":"Machamp","69":"Bellsprout","70":"Weepinbell","71":"Victreebel","72":"Tentacool","73":"Tentacruel","74":"Geodude","75":"Graveler","76":"Golem","77":"Ponyta","78":"Rapidash","79":"Slowpoke","80":"Slowbro","81":"Magnemite","82":"Magneton","83":"Farfetchd","84":"Doduo","85":"Dodrio","86":"Seel","87":"Dewgong","88":"Grimer","89":"Muk","90":"Shellder","91":"Cloyster","92":"Gastly","93":"Haunter","94":"Gengar","95":"Onix","96":"Drowzee","97":"Hypno","98":"Krabby","99":"Kingler","100":"Voltorb","101":"Electrode","102":"Exeggcute","103":"Exeggutor","104":"Cubone","105":"Marowak","106":"Hitmonlee","107":"Hitmonchan","108":"Lickitung","109":"Koffing","110":"Weezing","111":"Rhyhorn","112":"Rhydon","113":"Chansey","114":"Tangela","115":"Kangaskhan","116":"Horsea","117":"Seadra","118":"Goldeen","119":"Seaking","120":"Staryu","121":"Starmie","122":"Mr Mime","123":"Scyther","124":"Jynx","125":"Electabuzz","126":"Magmar","127":"Pinsir","128":"Tauros","129":"Magikarp","130":"Gyarados","131":"Lapras","132":"Ditto","133":"Eevee","134":"Vaporeon","135":"Jolteon","136":"Flareon","137":"Porygon","138":"Omanyte","139":"Omastar","140":"Kabuto","141":"Kabutops","142":"Aerodactyl","143":"Snorlax","144":"Articuno","145":"Zapdos","146":"Moltres","147":"Dratini","148":"Dragonair","149":"Dragonite","150":"Mewtwo","151":"Mew","152":"Chikorita","153":"Bayleef","154":"Meganium","155":"Cyndaquil","156":"Quilava","157":"Typhlosion","158":"Totodile","159":"Croconaw","160":"Feraligatr","161":"Sentret","162":"Furret","163":"Hoothoot","164":"Noctowl","165":"Ledyba","166":"Ledian","167":"Spinarak","168":"Ariados","169":"Crobat","170":"Chinchou","171":"Lanturn","172":"Pichu","173":"Cleffa","174":"Igglybuff","175":"Togepi","176":"Togetic","177":"Natu","178":"Xatu","179":"Mareep","180":"Flaaffy","181":"Ampharos","182":"Bellossom","183":"Marill","184":"Azumarill","185":"Sudowoodo","186":"Politoed","187":"Hoppip","188":"Skiploom","189":"Jumpluff","190":"Aipom","191":"Sunkern","192":"Sunflora","193":"Yanma","194":"Wooper","195":"Quagsire","196":"Espeon","197":"Umbreon","198":"Murkrow","199":"Slowking","200":"Misdreavus","201":"Unown","202":"Wobbuffet","203":"Girafarig","204":"Pineco","205":"Forretress","206":"Dunsparce","207":"Gligar","208":"Steelix","209":"Snubbull","210":"Granbull","211":"Qwilfish","212":"Scizor","213":"Shuckle","214":"Heracross","215":"Sneasel","216":"Teddiursa","217":"Ursaring","218":"Slugma","219":"Magcargo","220":"Swinub","221":"Piloswine","222":"Corsola","223":"Remoraid","224":"Octillery","225":"Delibird","226":"Mantine","227":"Skarmory","228":"Houndour","229":"Houndoom","230":"Kingdra","231":"Phanpy","232":"Donphan","233":"Porygon2","234":"Stantler","235":"Smeargle","236":"Tyrogue","237":"Hitmontop","238":"Smoochum","239":"Elekid","240":"Magby","241":"Miltank","242":"Blissey","243":"Raikou","244":"Entei","245":"Suicune","246":"Larvitar","247":"Pupitar","248":"Tyranitar","249":"Lugia","250":"Ho Oh","251":"Celebi","252":"Treecko","253":"Grovyle","254":"Sceptile","255":"Torchic","256":"Combusken","257":"Blaziken","258":"Mudkip","259":"Marshtomp","260":"Swampert","261":"Poochyena","262":"Mightyena","263":"Zigzagoon","264":"Linoone","265":"Wurmple","266":"Silcoon","267":"Beautifly","268":"Cascoon","269":"Dustox","270":"Lotad","271":"Lombre","272":"Ludicolo","273":"Seedot","274":"Nuzleaf","275":"Shiftry","276":"Taillow","277":"Swellow","278":"Wingull","279":"Pelipper","280":"Ralts","281":"Kirlia","282":"Gardevoir","283":"Surskit","284":"Masquerain","285":"Shroomish","286":"Breloom","287":"Slakoth","288":"Vigoroth","289":"Slaking","290":"Nincada","291":"Ninjask","292":"Shedinja","293":"Whismur","294":"Loudred","295":"Exploud","296":"Makuhita","297":"Hariyama","298":"Azurill","299":"Nosepass","300":"Skitty","301":"Delcatty","302":"Sableye","303":"Mawile","304":"Aron","305":"Lairon","306":"Aggron","307":"Meditite","308":"Medicham","309":"Electrike","310":"Manectric","311":"Plusle","312":"Minun","313":"Volbeat","314":"Illumise","315":"Roselia","316":"Gulpin","317":"Swalot","318":"Carvanha","319":"Sharpedo","320":"Wailmer","321":"Wailord","322":"Numel","323":"Camerupt","324":"Torkoal","325":"Spoink","326":"Grumpig","327":"Spinda","328":"Trapinch","329":"Vibrava","330":"Flygon","331":"Cacnea","332":"Cacturne","333":"Swablu","334":"Altaria","335":"Zangoose","336":"Seviper","337":"Lunatone","338":"Solrock","339":"Barboach","340":"Whiscash","341":"Corphish","342":"Crawdaunt","343":"Baltoy","344":"Claydol","345":"Lileep","346":"Cradily","347":"Anorith","348":"Armaldo","349":"Feebas","350":"Milotic","351":"Castform","352":"Kecleon","353":"Shuppet","354":"Banette","355":"Duskull","356":"Dusclops","357":"Tropius","358":"Chimecho","359":"Absol","360":"Wynaut","361":"Snorunt","362":"Glalie","363":"Spheal","364":"Sealeo","365":"Walrein","366":"Clamperl","367":"Huntail","368":"Gorebyss","369":"Relicanth","370":"Luvdisc","371":"Bagon","372":"Shelgon","373":"Salamence","374":"Beldum","375":"Metang","376":"Metagross","377":"Regirock","378":"Regice","379":"Registeel","380":"Latias","381":"Latios","382":"Kyogre","383":"Groudon","384":"Rayquaza","385":"Jirachi","386":"Deoxys","387":"Turtwig","388":"Grotle","389":"Torterra","390":"Chimchar","391":"Monferno","392":"Infernape","393":"Piplup","394":"Prinplup","395":"Empoleon","396":"Starly","397":"Staravia","398":"Staraptor","399":"Bidoof","400":"Bibarel","401":"Kricketot","402":"Kricketune","403":"Shinx","404":"Luxio","405":"Luxray","406":"Budew","407":"Roserade","408":"Cranidos","409":"Rampardos","410":"Shieldon","411":"Bastiodon","412":"Burmy","413":"Wormadam","414":"Mothim","415":"Combee","416":"Vespiquen","417":"Pachirisu","418":"Buizel","419":"Floatzel","420":"Cherubi","421":"Cherrim","422":"Shellos","423":"Gastrodon","424":"Ambipom","425":"Drifloon","426":"Drifblim","427":"Buneary","428":"Lopunny","429":"Mismagius","430":"Honchkrow","431":"Glameow","432":"Purugly","433":"Chingling","434":"Stunky","435":"Skuntank","436":"Bronzor","437":"Bronzong","438":"Bonsly","439":"Mime Jr","440":"Happiny","441":"Chatot","442":"Spiritomb","443":"Gible","444":"Gabite","445":"Garchomp","446":"Munchlax","447":"Riolu","448":"Lucario","449":"Hippopotas","450":"Hippowdon","451":"Skorupi","452":"Drapion","453":"Croagunk","454":"Toxicroak","455":"Carnivine","456":"Finneon","457":"Lumineon","458":"Mantyke","459":"Snover","460":"Abomasnow","461":"Weavile","462":"Magnezone","463":"Lickilicky","464":"Rhyperior","465":"Tangrowth","466":"Electivire","467":"Magmortar","468":"Togekiss","469":"Yanmega","470":"Leafeon","471":"Glaceon","472":"Gliscor","473":"Mamoswine","474":"Porygon Z","475":"Gallade","476":"Probopass","477":"Dusknoir","478":"Froslass","479":"Rotom","480":"Uxie","481":"Mesprit","482":"Azelf","483":"Dialga","484":"Palkia","485":"Heatran","486":"Regigigas","487":"Giratina","488":"Cresselia","489":"Phione","490":"Manaphy","491":"Darkrai","492":"Shaymin","493":"Arceus","494":"Victini","495":"Snivy","496":"Servine","497":"Serperior","498":"Tepig","499":"Pignite","500":"Emboar","501":"Oshawott","502":"Dewott","503":"Samurott","504":"Patrat","505":"Watchog","506":"Lillipup","507":"Herdier","508":"Stoutland","509":"Purrloin","510":"Liepard","511":"Pansage","512":"Simisage","513":"Pansear","514":"Simisear","515":"Panpour","516":"Simipour","517":"Munna","518":"Musharna","519":"Pidove","520":"Tranquill","521":"Unfezant","522":"Blitzle","523":"Zebstrika","524":"Roggenrola","525":"Boldore","526":"Gigalith","527":"Woobat","528":"Swoobat","529":"Drilbur","530":"Excadrill","531":"Audino","532":"Timburr","533":"Gurdurr","534":"Conkeldurr","535":"Tympole","536":"Palpitoad","537":"Seismitoad","538":"Throh","539":"Sawk","540":"Sewaddle","541":"Swadloon","542":"Leavanny","543":"Venipede","544":"Whirlipede","545":"Scolipede","546":"Cottonee","547":"Whimsicott","548":"Petilil","549":"Lilligant","550":"Basculin","551":"Sandile","552":"Krokorok","553":"Krookodile","554":"Darumaka","555":"Darmanitan","556":"Maractus","557":"Dwebble","558":"Crustle","559":"Scraggy","560":"Scrafty","561":"Sigilyph","562":"Yamask","563":"Cofagrigus","564":"Tirtouga","565":"Carracosta","566":"Archen","567":"Archeops","568":"Trubbish","569":"Garbodor","570":"Zorua","571":"Zoroark","572":"Minccino","573":"Cinccino","574":"Gothita","575":"Gothorita","576":"Gothitelle","577":"Solosis","578":"Duosion","579":"Reuniclus","580":"Ducklett","581":"Swanna","582":"Vanillite","583":"Vanillish","584":"Vanilluxe","585":"Deerling","586":"Sawsbuck","587":"Emolga","588":"Karrablast","589":"Escavalier","590":"Foongus","591":"Amoonguss","592":"Frillish","593":"Jellicent","594":"Alomomola","595":"Joltik","596":"Galvantula","597":"Ferroseed","598":"Ferrothorn","599":"Klink","600":"Klang","601":"Klinklang","602":"Tynamo","603":"Eelektrik","604":"Eelektross","605":"Elgyem","606":"Beheeyem","607":"Litwick","608":"Lampent","609":"Chandelure","610":"Axew","611":"Fraxure","612":"Haxorus","613":"Cubchoo","614":"Beartic","615":"Cryogonal","616":"Shelmet","617":"Accelgor","618":"Stunfisk","619":"Mienfoo","620":"Mienshao","621":"Druddigon","622":"Golett","623":"Golurk","624":"Pawniard","625":"Bisharp","626":"Bouffalant","627":"Rufflet","628":"Braviary","629":"Vullaby","630":"Mandibuzz","631":"Heatmor","632":"Durant","633":"Deino","634":"Zweilous","635":"Hydreigon","636":"Larvesta","637":"Volcarona","638":"Cobalion","639":"Terrakion","640":"Virizion","641":"Tornadus","642":"Thundurus","643":"Reshiram","644":"Zekrom","645":"Landorus","646":"Kyurem","647":"Keldeo","648":"Meloetta","649":"Genesect","650":"Chespin","651":"Quilladin","652":"Chesnaught","653":"Fennekin","654":"Braixen","655":"Delphox","656":"Froakie","657":"Frogadier","658":"Greninja","659":"Bunnelby","660":"Diggersby","661":"Fletchling","662":"Fletchinder","663":"Talonflame","664":"Scatterbug","665":"Spewpa","666":"Vivillon","667":"Litleo","668":"Pyroar","669":"Flabebe","670":"Floette","671":"Florges","672":"Skiddo","673":"Gogoat","674":"Pancham","675":"Pangoro","676":"Furfrou","677":"Espurr","678":"Meowstic","679":"Honedge","680":"Doublade","681":"Aegislash","682":"Spritzee","683":"Aromatisse","684":"Swirlix","685":"Slurpuff","686":"Inkay","687":"Malamar","688":"Binacle","689":"Barbaracle","690":"Skrelp","691":"Dragalge","692":"Clauncher","693":"Clawitzer","694":"Helioptile","695":"Heliolisk","696":"Tyrunt","697":"Tyrantrum","698":"Amaura","699":"Aurorus","700":"Sylveon","701":"Hawlucha","702":"Dedenne","703":"Carbink","704":"Goomy","705":"Sliggoo","706":"Goodra","707":"Klefki","708":"Phantump","709":"Trevenant","710":"Pumpkaboo","711":"Gourgeist","712":"Bergmite","713":"Avalugg","714":"Noibat","715":"Noivern","716":"Xerneas","717":"Yveltal","718":"Zygarde","719":"Diancie","720":"Hoopa","721":"Volcanion","722":"Rowlet","723":"Dartrix","724":"Decidueye","725":"Litten","726":"Torracat","727":"Incineroar","728":"Popplio","729":"Brionne","730":"Primarina","731":"Pikipek","732":"Trumbeak","733":"Toucannon","734":"Yungoos","735":"Gumshoos","736":"Grubbin","737":"Charjabug","738":"Vikavolt","739":"Crabrawler","740":"Crabominable","741":"Oricorio","742":"Cutiefly","743":"Ribombee","744":"Rockruff","745":"Lycanroc","746":"Wishiwashi","747":"Mareanie","748":"Toxapex","749":"Mudbray","750":"Mudsdale","751":"Dewpider","752":"Araquanid","753":"Fomantis","754":"Lurantis","755":"Morelull","756":"Shiinotic","757":"Salandit","758":"Salazzle","759":"Stufful","760":"Bewear","761":"Bounsweet","762":"Steenee","763":"Tsareena","764":"Comfey","765":"Oranguru","766":"Passimian","767":"Wimpod","768":"Golisopod","769":"Sandygast","770":"Palossand","771":"Pyukumuku","772":"Type Null","773":"Silvally","774":"Minior","775":"Komala","776":"Turtonator","777":"Togedemaru","778":"Mimikyu","779":"Bruxish","780":"Drampa","781":"Dhelmise","782":"Jangmo O","783":"Hakamo O","784":"Kommo O","785":"Tapu Koko","786":"Tapu Lele","787":"Tapu Bulu","788":"Tapu Fini","789":"Cosmog","790":"Cosmoem","791":"Solgaleo","792":"Lunala","793":"Nihilego","794":"Buzzwole","795":"Pheromosa","796":"Xurkitree","797":"Celesteela","798":"Kartana","799":"Guzzlord","800":"Necrozma","801":"Magearna","802":"Marshadow","803":"Poipole","804":"Naganadel","805":"Stakataka","806":"Blacephalon","807":"Zeraora","808":"Meltan","809":"Melmetal","810":"Grookey","811":"Thwackey","812":"Rillaboom","813":"Scorbunny","814":"Raboot","815":"Cinderace","816":"Sobble","817":"Drizzile","818":"Inteleon","819":"Skwovet","820":"Greedent","821":"Rookidee","822":"Corvisquire","823":"Corviknight","824":"Blipbug","825":"Dottler","826":"Orbeetle","827":"Nickit","828":"Thievul","829":"Gossifleur","830":"Eldegoss","831":"Wooloo","832":"Dubwool","833":"Chewtle","834":"Drednaw","835":"Yamper","836":"Boltund","837":"Rolycoly","838":"Carkol","839":"Coalossal","840":"Applin","841":"Flapple","842":"Appletun","843":"Silicobra","844":"Sandaconda","845":"Cramorant","846":"Arrokuda","847":"Barraskewda","848":"Toxel","849":"Toxtricity","850":"Sizzlipede","851":"Centiskorch","852":"Clobbopus","853":"Grapploct","854":"Sinistea","855":"Polteageist","856":"Hatenna","857":"Hattrem","858":"Hatterene","859":"Impidimp","860":"Morgrem","861":"Grimmsnarl","862":"Obstagoon","863":"Perrserker","864":"Cursola","865":"Sirfetchd","866":"Mr Rime","867":"Runerigus","868":"Milcery","869":"Alcremie","870":"Falinks","871":"Pincurchin","872":"Snom","873":"Frosmoth","874":"Stonjourner","875":"Eiscue","876":"Indeedee","877":"Morpeko","878":"Cufant","879":"Copperajah","880":"Dracozolt","881":"Arctozolt","882":"Dracovish","883":"Arctovish","884":"Duraludon","885":"Dreepy","886":"Drakloak","887":"Dragapult","888":"Zacian","889":"Zamazenta","890":"Eternatus","891":"Kubfu","892":"Urshifu","893":"Zarude","894":"Regieleki","895":"Regidrago","896":"Glastrier","897":"Spectrier","898":"Calyrex","899":"Wyrdeer","900":"Kleavor","901":"Ursaluna","902":"Basculegion","903":"Sneasler","904":"Overqwil","905":"Enamorus","906":"Sprigatito","907":"Floragato","908":"Meowscarada","909":"Fuecoco","910":"Crocalor","911":"Skeledirge","912":"Quaxly","913":"Quaxwell","914":"Quaquaval","915":"Lechonk","916":"Oinkologne","917":"Tarountula","918":"Spidops","919":"Nymble","920":"Lokix","921":"Pawmi","922":"Pawmo","923":"Pawmot","924":"Tandemaus","925":"Maushold","926":"Fidough","927":"Dachsbun","928":"Smoliv","929":"Dolliv","930":"Arboliva","931":"Squawkabilly","932":"Nacli","933":"Naclstack","934":"Garganacl","935":"Charcadet","936":"Armarouge","937":"Ceruledge","938":"Tadbulb","939":"Bellibolt","940":"Wattrel","941":"Kilowattrel","942":"Maschiff","943":"Mabosstiff","944":"Shroodle","945":"Grafaiai","946":"Bramblin","947":"Brambleghast","948":"Toedscool","949":"Toedscruel","950":"Klawf","951":"Capsakid","952":"Scovillain","953":"Rellor","954":"Rabsca","955":"Flittle","956":"Espathra","957":"Tinkatink","958":"Tinkatuff","959":"Tinkaton","960":"Wiglett","961":"Wugtrio","962":"Bombirdier","963":"Finizen","964":"Palafin","965":"Varoom","966":"Revavroom","967":"Cyclizar","968":"Orthworm","969":"Glimmet","970":"Glimmora","971":"Greavard","972":"Houndstone","973":"Flamigo","974":"Cetoddle","975":"Cetitan","976":"Veluza","977":"Dondozo","978":"Tatsugiri","979":"Annihilape","980":"Clodsire","981":"Farigiraf","982":"Dudunsparce","983":"Kingambit","984":"Great Tusk","985":"Scream Tail","986":"Brute Bonnet","987":"Flutter Mane","988":"Slither Wing","989":"Sandy Shocks","990":"Iron Treads","991":"Iron Bundle","992":"Iron Hands","993":"Iron Jugulis","994":"Iron Moth","995":"Iron Thorns","996":"Frigibax","997":"Arctibax","998":"Baxcalibur","999":"Gimmighoul","1000":"Gholdengo","1001":"Wo Chien","1002":"Chien Pao","1003":"Ting Lu","1004":"Chi Yu","1005":"Roaring Moon","1006":"Iron Valiant","1007":"Koraidon","1008":"Miraidon","1009":"Walking Wake","1010":"Iron Leaves","1011":"Dipplin","1012":"Poltchageist","1013":"Sinistcha","1014":"Okidogi","1015":"Munkidori","1016":"Fezandipiti","1017":"Ogerpon","1018":"Archaludon","1019":"Hydrapple","1020":"Gouging Fire","1021":"Raging Bolt","1022":"Iron Boulder","1023":"Iron Crown","1024":"Terapagos","1025":"Pecharunt","2019":"Alola Rattata","2020":"Alola Raticate","2026":"Alola Raichu","2027":"Alola Sandshrew","2028":"Alola Sandslash","2037":"Alola Vulpix","2038":"Alola Ninetales","2050":"Alola Diglett","2051":"Alola Dugtrio","2052":"Alola Meowth","2053":"Alola Persian","2074":"Alola Geodude","2075":"Alola Graveler","2076":"Alola Golem","2088":"Alola Grimer","2089":"Alola Muk","2103":"Alola Exeggutor","2105":"Alola Marowak","2658":"Battle Bond Greninja","2670":"Eternal Floette","4052":"Galar Meowth","4077":"Galar Ponyta","4078":"Galar Rapidash","4079":"Galar Slowpoke","4080":"Galar Slowbro","4083":"Galar Farfetchd","4110":"Galar Weezing","4122":"Galar Mr Mime","4144":"Galar Articuno","4145":"Galar Zapdos","4146":"Galar Moltres","4199":"Galar Slowking","4222":"Galar Corsola","4263":"Galar Zigzagoon","4264":"Galar Linoone","4554":"Galar Darumaka","4555":"Galar Darmanitan","4562":"Galar Yamask","4618":"Galar Stunfisk","6058":"Hisui Growlithe","6059":"Hisui Arcanine","6100":"Hisui Voltorb","6101":"Hisui Electrode","6157":"Hisui Typhlosion","6211":"Hisui Qwilfish","6215":"Hisui Sneasel","6503":"Hisui Samurott","6549":"Hisui Lilligant","6550":"Hisui Basculin","6570":"Hisui Zorua","6571":"Hisui Zoroark","6628":"Hisui Braviary","6705":"Hisui Sliggoo","6706":"Hisui Goodra","6713":"Hisui Avalugg","6724":"Hisui Decidueye","8128":"Paldea Tauros","8194":"Paldea Wooper","8901":"Bloodmoon Ursaluna"},"moves":{"0":"None","1":"Pound","2":"Karate Chop","3":"Double Slap","4":"Comet Punch","5":"Mega Punch","6":"Pay Day","7":"Fire Punch","8":"Ice Punch","9":"Thunder Punch","10":"Scratch","11":"Vise Grip","12":"Guillotine","13":"Razor Wind","14":"Swords Dance","15":"Cut","16":"Gust","17":"Wing Attack","18":"Whirlwind","19":"Fly","20":"Bind","21":"Slam","22":"Vine Whip","23":"Stomp","24":"Double Kick","25":"Mega Kick","26":"Jump Kick","27":"Rolling Kick","28":"Sand Attack","29":"Headbutt","30":"Horn Attack","31":"Fury Attack","32":"Horn Drill","33":"Tackle","34":"Body Slam","35":"Wrap","36":"Take Down","37":"Thrash","38":"Double Edge","39":"Tail Whip","40":"Poison Sting","41":"Twineedle","42":"Pin Missile","43":"Leer","44":"Bite","45":"Growl","46":"Roar","47":"Sing","48":"Supersonic","49":"Sonic Boom","50":"Disable","51":"Acid","52":"Ember","53":"Flamethrower","54":"Mist","55":"Water Gun","56":"Hydro Pump","57":"Surf","58":"Ice Beam","59":"Blizzard","60":"Psybeam","61":"Bubble Beam","62":"Aurora Beam","63":"Hyper Beam","64":"Peck","65":"Drill Peck","66":"Submission","67":"Low Kick","68":"Counter","69":"Seismic Toss","70":"Strength","71":"Absorb","72":"Mega Drain","73":"Leech Seed","74":"Growth","75":"Razor Leaf","76":"Solar Beam","77":"Poison Powder","78":"Stun Spore","79":"Sleep Powder","80":"Petal Dance","81":"String Shot","82":"Dragon Rage","83":"Fire Spin","84":"Thunder Shock","85":"Thunderbolt","86":"Thunder Wave","87":"Thunder","88":"Rock Throw","89":"Earthquake","90":"Fissure","91":"Dig","92":"Toxic","93":"Confusion","94":"Psychic","95":"Hypnosis","96":"Meditate","97":"Agility","98":"Quick Attack","99":"Rage","100":"Teleport","101":"Night Shade","102":"Mimic","103":"Screech","104":"Double Team","105":"Recover","106":"Harden","107":"Minimize","108":"Smokescreen","109":"Confuse Ray","110":"Withdraw","111":"Defense Curl","112":"Barrier","113":"Light Screen","114":"Haze","115":"Reflect","116":"Focus Energy","117":"Bide","118":"Metronome","119":"Mirror Move","120":"Self Destruct","121":"Egg Bomb","122":"Lick","123":"Smog","124":"Sludge","125":"Bone Club","126":"Fire Blast","127":"Waterfall","128":"Clamp","129":"Swift","130":"Skull Bash","131":"Spike Cannon","132":"Constrict","133":"Amnesia","134":"Kinesis","135":"Soft Boiled","136":"High Jump Kick","137":"Glare","138":"Dream Eater","139":"Poison Gas","140":"Barrage","141":"Leech Life","142":"Lovely Kiss","143":"Sky Attack","144":"Transform","145":"Bubble","146":"Dizzy Punch","147":"Spore","148":"Flash","149":"Psywave","150":"Splash","151":"Acid Armor","152":"Crabhammer","153":"Explosion","154":"Fury Swipes","155":"Bonemerang","156":"Rest","157":"Rock Slide","158":"Hyper Fang","159":"Sharpen","160":"Conversion","161":"Tri Attack","162":"Super Fang","163":"Slash","164":"Substitute","165":"Struggle","166":"Sketch","167":"Triple Kick","168":"Thief","169":"Spider Web","170":"Mind Reader","171":"Nightmare","172":"Flame Wheel","173":"Snore","174":"Curse","175":"Flail","176":"Conversion 2","177":"Aeroblast","178":"Cotton Spore","179":"Reversal","180":"Spite","181":"Powder Snow","182":"Protect","183":"Mach Punch","184":"Scary Face","185":"Feint Attack","186":"Sweet Kiss","187":"Belly Drum","188":"Sludge Bomb","189":"Mud Slap","190":"Octazooka","191":"Spikes","192":"Zap Cannon","193":"Foresight","194":"Destiny Bond","195":"Perish Song","196":"Icy Wind","197":"Detect","198":"Bone Rush","199":"Lock On","200":"Outrage","201":"Sandstorm","202":"Giga Drain","203":"Endure","204":"Charm","205":"Rollout","206":"False Swipe","207":"Swagger","208":"Milk Drink","209":"Spark","210":"Fury Cutter","211":"Steel Wing","212":"Mean Look","213":"Attract","214":"Sleep Talk","215":"Heal Bell","216":"Return","217":"Present","218":"Frustration","219":"Safeguard","220":"Pain Split","221":"Sacred Fire","222":"Magnitude","223":"Dynamic Punch","224":"Megahorn","225":"Dragon Breath","226":"Baton Pass","227":"Encore","228":"Pursuit","229":"Rapid Spin","230":"Sweet Scent","231":"Iron Tail","232":"Metal Claw","233":"Vital Throw","234":"Morning Sun","235":"Synthesis","236":"Moonlight","237":"Hidden Power","238":"Cross Chop","239":"Twister","240":"Rain Dance","241":"Sunny Day","242":"Crunch","243":"Mirror Coat","244":"Psych Up","245":"Extreme Speed","246":"Ancient Power","247":"Shadow Ball","248":"Future Sight","249":"Rock Smash","250":"Whirlpool","251":"Beat Up","252":"Fake Out","253":"Uproar","254":"Stockpile","255":"Spit Up","256":"Swallow","257":"Heat Wave","258":"Hail","259":"Torment","260":"Flatter","261":"Will O Wisp","262":"Memento","263":"Facade","264":"Focus Punch","265":"Smelling Salts","266":"Follow Me","267":"Nature Power","268":"Charge","269":"Taunt","270":"Helping Hand","271":"Trick","272":"Role Play","273":"Wish","274":"Assist","275":"Ingrain","276":"Superpower","277":"Magic Coat","278":"Recycle","279":"Revenge","280":"Brick Break","281":"Yawn","282":"Knock Off","283":"Endeavor","284":"Eruption","285":"Skill Swap","286":"Imprison","287":"Refresh","288":"Grudge","289":"Snatch","290":"Secret Power","291":"Dive","292":"Arm Thrust","293":"Camouflage","294":"Tail Glow","295":"Luster Purge","296":"Mist Ball","297":"Feather Dance","298":"Teeter Dance","299":"Blaze Kick","300":"Mud Sport","301":"Ice Ball","302":"Needle Arm","303":"Slack Off","304":"Hyper Voice","305":"Poison Fang","306":"Crush Claw","307":"Blast Burn","308":"Hydro Cannon","309":"Meteor Mash","310":"Astonish","311":"Weather Ball","312":"Aromatherapy","313":"Fake Tears","314":"Air Cutter","315":"Overheat","316":"Odor Sleuth","317":"Rock Tomb","318":"Silver Wind","319":"Metal Sound","320":"Grass Whistle","321":"Tickle","322":"Cosmic Power","323":"Water Spout","324":"Signal Beam","325":"Shadow Punch","326":"Extrasensory","327":"Sky Uppercut","328":"Sand Tomb","329":"Sheer Cold","330":"Muddy Water","331":"Bullet Seed","332":"Aerial Ace","333":"Icicle Spear","334":"Iron Defense","335":"Block","336":"Howl","337":"Dragon Claw","338":"Frenzy Plant","339":"Bulk Up","340":"Bounce","341":"Mud Shot","342":"Poison Tail","343":"Covet","344":"Volt Tackle","345":"Magical Leaf","346":"Water Sport","347":"Calm Mind","348":"Leaf Blade","349":"Dragon Dance","350":"Rock Blast","351":"Shock Wave","352":"Water Pulse","353":"Doom Desire","354":"Psycho Boost","355":"Roost","356":"Gravity","357":"Miracle Eye","358":"Wake Up Slap","359":"Hammer Arm","360":"Gyro Ball","361":"Healing Wish","362":"Brine","363":"Natural Gift","364":"Feint","365":"Pluck","366":"Tailwind","367":"Acupressure","368":"Metal Burst","369":"U Turn","370":"Close Combat","371":"Payback","372":"Assurance","373":"Embargo","374":"Fling","375":"Psycho Shift","376":"Trump Card","377":"Heal Block","378":"Wring Out","379":"Power Trick","380":"Gastro Acid","381":"Lucky Chant","382":"Me First","383":"Copycat","384":"Power Swap","385":"Guard Swap","386":"Punishment","387":"Last Resort","388":"Worry Seed","389":"Sucker Punch","390":"Toxic Spikes","391":"Heart Swap","392":"Aqua Ring","393":"Magnet Rise","394":"Flare Blitz","395":"Force Palm","396":"Aura Sphere","397":"Rock Polish","398":"Poison Jab","399":"Dark Pulse","400":"Night Slash","401":"Aqua Tail","402":"Seed Bomb","403":"Air Slash","404":"X Scissor","405":"Bug Buzz","406":"Dragon Pulse","407":"Dragon Rush","408":"Power Gem","409":"Drain Punch","410":"Vacuum Wave","411":"Focus Blast","412":"Energy Ball","413":"Brave Bird","414":"Earth Power","415":"Switcheroo","416":"Giga Impact","417":"Nasty Plot","418":"Bullet Punch","419":"Avalanche","420":"Ice Shard","421":"Shadow Claw","422":"Thunder Fang","423":"Ice Fang","424":"Fire Fang","425":"Shadow Sneak","426":"Mud Bomb","427":"Psycho Cut","428":"Zen Headbutt","429":"Mirror Shot","430":"Flash Cannon","431":"Rock Climb","432":"Defog","433":"Trick Room","434":"Draco Meteor","435":"Discharge","436":"Lava Plume","437":"Leaf Storm","438":"Power Whip","439":"Rock Wrecker","440":"Cross Poison","441":"Gunk Shot","442":"Iron Head","443":"Magnet Bomb","444":"Stone Edge","445":"Captivate","446":"Stealth Rock","447":"Grass Knot","448":"Chatter","449":"Judgment","450":"Bug Bite","451":"Charge Beam","452":"Wood Hammer","453":"Aqua Jet","454":"Attack Order","455":"Defend Order","456":"Heal Order","457":"Head Smash","458":"Double Hit","459":"Roar Of Time","460":"Spacial Rend","461":"Lunar Dance","462":"Crush Grip","463":"Magma Storm","464":"Dark Void","465":"Seed Flare","466":"Ominous Wind","467":"Shadow Force","468":"Hone Claws","469":"Wide Guard","470":"Guard Split","471":"Power Split","472":"Wonder Room","473":"Psyshock","474":"Venoshock","475":"Autotomize","476":"Rage Powder","477":"Telekinesis","478":"Magic Room","479":"Smack Down","480":"Storm Throw","481":"Flame Burst","482":"Sludge Wave","483":"Quiver Dance","484":"Heavy Slam","485":"Synchronoise","486":"Electro Ball","487":"Soak","488":"Flame Charge","489":"Coil","490":"Low Sweep","491":"Acid Spray","492":"Foul Play","493":"Simple Beam","494":"Entrainment","495":"After You","496":"Round","497":"Echoed Voice","498":"Chip Away","499":"Clear Smog","500":"Stored Power","501":"Quick Guard","502":"Ally Switch","503":"Scald","504":"Shell Smash","505":"Heal Pulse","506":"Hex","507":"Sky Drop","508":"Shift Gear","509":"Circle Throw","510":"Incinerate","511":"Quash","512":"Acrobatics","513":"Reflect Type","514":"Retaliate","515":"Final Gambit","516":"Bestow","517":"Inferno","518":"Water Pledge","519":"Fire Pledge","520":"Grass Pledge","521":"Volt Switch","522":"Struggle Bug","523":"Bulldoze","524":"Frost Breath","525":"Dragon Tail","526":"Work Up","527":"Electroweb","528":"Wild Charge","529":"Drill Run","530":"Dual Chop","531":"Heart Stamp","532":"Horn Leech","533":"Sacred Sword","534":"Razor Shell","535":"Heat Crash","536":"Leaf Tornado","537":"Steamroller","538":"Cotton Guard","539":"Night Daze","540":"Psystrike","541":"Tail Slap","542":"Hurricane","543":"Head Charge","544":"Gear Grind","545":"Searing Shot","546":"Techno Blast","547":"Relic Song","548":"Secret Sword","549":"Glaciate","550":"Bolt Strike","551":"Blue Flare","552":"Fiery Dance","553":"Freeze Shock","554":"Ice Burn","555":"Snarl","556":"Icicle Crash","557":"V Create","558":"Fusion Flare","559":"Fusion Bolt","560":"Flying Press","561":"Mat Block","562":"Belch","563":"Rototiller","564":"Sticky Web","565":"Fell Stinger","566":"Phantom Force","567":"Trick Or Treat","568":"Noble Roar","569":"Ion Deluge","570":"Parabolic Charge","571":"Forests Curse","572":"Petal Blizzard","573":"Freeze Dry","574":"Disarming Voice","575":"Parting Shot","576":"Topsy Turvy","577":"Draining Kiss","578":"Crafty Shield","579":"Flower Shield","580":"Grassy Terrain","581":"Misty Terrain","582":"Electrify","583":"Play Rough","584":"Fairy Wind","585":"Moonblast","586":"Boomburst","587":"Fairy Lock","588":"Kings Shield","589":"Play Nice","590":"Confide","591":"Diamond Storm","592":"Steam Eruption","593":"Hyperspace Hole","594":"Water Shuriken","595":"Mystical Fire","596":"Spiky Shield","597":"Aromatic Mist","598":"Eerie Impulse","599":"Venom Drench","600":"Powder","601":"Geomancy","602":"Magnetic Flux","603":"Happy Hour","604":"Electric Terrain","605":"Dazzling Gleam","606":"Celebrate","607":"Hold Hands","608":"Baby Doll Eyes","609":"Nuzzle","610":"Hold Back","611":"Infestation","612":"Power Up Punch","613":"Oblivion Wing","614":"Thousand Arrows","615":"Thousand Waves","616":"Lands Wrath","617":"Light Of Ruin","618":"Origin Pulse","619":"Precipice Blades","620":"Dragon Ascent","621":"Hyperspace Fury","622":"Breakneck Blitz Physical","623":"Breakneck Blitz Special","624":"All Out Pummeling Physical","625":"All Out Pummeling Special","626":"Supersonic Skystrike Physical","627":"Supersonic Skystrike Special","628":"Acid Downpour Physical","629":"Acid Downpour Special","630":"Tectonic Rage Physical","631":"Tectonic Rage Special","632":"Continental Crush Physical","633":"Continental Crush Special","634":"Savage Spin Out Physical","635":"Savage Spin Out Special","636":"Never Ending Nightmare Physical","637":"Never Ending Nightmare Special","638":"Corkscrew Crash Physical","639":"Corkscrew Crash Special","640":"Inferno Overdrive Physical","641":"Inferno Overdrive Special","642":"Hydro Vortex Physical","643":"Hydro Vortex Special","644":"Bloom Doom Physical","645":"Bloom Doom Special","646":"Gigavolt Havoc Physical","647":"Gigavolt Havoc Special","648":"Shattered Psyche Physical","649":"Shattered Psyche Special","650":"Subzero Slammer Physical","651":"Subzero Slammer Special","652":"Devastating Drake Physical","653":"Devastating Drake Special","654":"Black Hole Eclipse Physical","655":"Black Hole Eclipse Special","656":"Twinkle Tackle Physical","657":"Twinkle Tackle Special","658":"Catastropika","659":"Shore Up","660":"First Impression","661":"Baneful Bunker","662":"Spirit Shackle","663":"Darkest Lariat","664":"Sparkling Aria","665":"Ice Hammer","666":"Floral Healing","667":"High Horsepower","668":"Strength Sap","669":"Solar Blade","670":"Leafage","671":"Spotlight","672":"Toxic Thread","673":"Laser Focus","674":"Gear Up","675":"Throat Chop","676":"Pollen Puff","677":"Anchor Shot","678":"Psychic Terrain","679":"Lunge","680":"Fire Lash","681":"Power Trip","682":"Burn Up","683":"Speed Swap","684":"Smart Strike","685":"Purify","686":"Revelation Dance","687":"Core Enforcer","688":"Trop Kick","689":"Instruct","690":"Beak Blast","691":"Clanging Scales","692":"Dragon Hammer","693":"Brutal Swing","694":"Aurora Veil","695":"Sinister Arrow Raid","696":"Malicious Moonsault","697":"Oceanic Operetta","698":"Guardian Of Alola","699":"Soul Stealing 7 Star Strike","700":"Stoked Sparksurfer","701":"Pulverizing Pancake","702":"Extreme Evoboost","703":"Genesis Supernova","704":"Shell Trap","705":"Fleur Cannon","706":"Psychic Fangs","707":"Stomping Tantrum","708":"Shadow Bone","709":"Accelerock","710":"Liquidation","711":"Prismatic Laser","712":"Spectral Thief","713":"Sunsteel Strike","714":"Moongeist Beam","715":"Tearful Look","716":"Zing Zap","717":"Natures Madness","718":"Multi Attack","719":"Ten Million Volt Thunderbolt","720":"Mind Blown","721":"Plasma Fists","722":"Photon Geyser","723":"Light That Burns The Sky","724":"Searing Sunraze Smash","725":"Menacing Moonraze Maelstrom","726":"Lets Snuggle Forever","727":"Splintered Stormshards","728":"Clangorous Soulblaze","729":"Zippy Zap","730":"Splishy Splash","731":"Floaty Fall","732":"Pika Papow","733":"Bouncy Bubble","734":"Buzzy Buzz","735":"Sizzly Slide","736":"Glitzy Glow","737":"Baddy Bad","738":"Sappy Seed","739":"Freezy Frost","740":"Sparkly Swirl","741":"Veevee Volley","742":"Double Iron Bash","743":"Max Guard","744":"Dynamax Cannon","745":"Snipe Shot","746":"Jaw Lock","747":"Stuff Cheeks","748":"No Retreat","749":"Tar Shot","750":"Magic Powder","751":"Dragon Darts","752":"Teatime","753":"Octolock","754":"Bolt Beak","755":"Fishious Rend","756":"Court Change","757":"Max Flare","758":"Max Flutterby","759":"Max Lightning","760":"Max Strike","761":"Max Knuckle","762":"Max Phantasm","763":"Max Hailstorm","764":"Max Ooze","765":"Max Geyser","766":"Max Airstream","767":"Max Starfall","768":"Max Wyrmwind","769":"Max Mindstorm","770":"Max Rockfall","771":"Max Quake","772":"Max Darkness","773":"Max Overgrowth","774":"Max Steelspike","775":"Clangorous Soul","776":"Body Press","777":"Decorate","778":"Drum Beating","779":"Snap Trap","780":"Pyro Ball","781":"Behemoth Blade","782":"Behemoth Bash","783":"Aura Wheel","784":"Breaking Swipe","785":"Branch Poke","786":"Overdrive","787":"Apple Acid","788":"Grav Apple","789":"Spirit Break","790":"Strange Steam","791":"Life Dew","792":"Obstruct","793":"False Surrender","794":"Meteor Assault","795":"Eternabeam","796":"Steel Beam","797":"Expanding Force","798":"Steel Roller","799":"Scale Shot","800":"Meteor Beam","801":"Shell Side Arm","802":"Misty Explosion","803":"Grassy Glide","804":"Rising Voltage","805":"Terrain Pulse","806":"Skitter Smack","807":"Burning Jealousy","808":"Lash Out","809":"Poltergeist","810":"Corrosive Gas","811":"Coaching","812":"Flip Turn","813":"Triple Axel","814":"Dual Wingbeat","815":"Scorching Sands","816":"Jungle Healing","817":"Wicked Blow","818":"Surging Strikes","819":"Thunder Cage","820":"Dragon Energy","821":"Freezing Glare","822":"Fiery Wrath","823":"Thunderous Kick","824":"Glacial Lance","825":"Astral Barrage","826":"Eerie Spell","827":"Dire Claw","828":"Psyshield Bash","829":"Power Shift","830":"Stone Axe","831":"Springtide Storm","832":"Mystical Power","833":"Raging Fury","834":"Wave Crash","835":"Chloroblast","836":"Mountain Gale","837":"Victory Dance","838":"Headlong Rush","839":"Barb Barrage","840":"Esper Wing","841":"Bitter Malice","842":"Shelter","843":"Triple Arrows","844":"Infernal Parade","845":"Ceaseless Edge","846":"Bleakwind Storm","847":"Wildbolt Storm","848":"Sandsear Storm","849":"Lunar Blessing","850":"Take Heart","851":"G Max Befuddle","852":"G Max Volt Crash","853":"G Max Gold Rush","854":"G Max Chi Strike","855":"G Max Terror","856":"G Max Resonance","857":"G Max Cuddle","858":"G Max Replenish","859":"G Max Malodor","860":"G Max Stonesurge","861":"G Max Wind Rage","862":"G Max Stun Shock","863":"G Max Finale","864":"G Max Depletion","865":"G Max Gravitas","866":"G Max Volcalith","867":"G Max Sandblast","868":"G Max Snooze","869":"G Max Tartness","870":"G Max Sweetness","871":"G Max Smite","872":"G Max Steelsurge","873":"G Max Meltdown","874":"G Max Foam Burst","875":"G Max Centiferno","876":"G Max Vine Lash","877":"G Max Cannonade","878":"G Max Drum Solo","879":"G Max Fireball","880":"G Max Hydrosnipe","881":"G Max One Blow","882":"Tera Blast","883":"Silk Trap","884":"Axe Kick","885":"Last Respects","886":"Lumina Crash","887":"Order Up","888":"Jet Punch","889":"Spicy Extract","890":"Spin Out","891":"Population Bomb","892":"Ice Spinner","893":"Glaive Rush","894":"Revival Blessing","895":"Salt Cure","896":"Triple Dive","897":"Mortal Spin","898":"Doodle","899":"Fillet Away","900":"Kowtow Cleave","901":"Flower Trick","902":"Torch Song","903":"Aqua Step","904":"Raging Bull","905":"Make It Rain","906":"Psyblade","907":"Hydro Steam","908":"Ruination","909":"Collision Course","910":"Electro Drift","911":"Shed Tail","912":"Chilly Reception","913":"Tidy Up","914":"Snowscape","915":"Pounce","916":"Trailblaze","917":"Chilling Water","918":"Hyper Drill","919":"Twin Beam","920":"Rage Fist","921":"Armor Cannon","922":"Bitter Blade","923":"Double Shock","924":"Gigaton Hammer","925":"Comeuppance","926":"Aqua Cutter","927":"Blazing Torque","928":"Wicked Torque","929":"Noxious Torque","930":"Combat Torque","931":"Magical Torque","932":"Blood Moon","933":"Matcha Gotcha","934":"Syrup Bomb","935":"Ivy Cudgel","936":"Electro Shot","937":"Tera Starstorm","938":"Fickle Beam","939":"Burning Bulwark","940":"Thunderclap","941":"Mighty Cleave","942":"Tachyon Cutter","943":"Hard Press","944":"Dragon Cheer","945":"Alluring Voice","946":"Temper Flare","947":"Supercell Slam","948":"Psychic Noise","949":"Upper Hand","950":"Malignant Chain","951":"Nihil Light"},"achv":[{"k":"CLASSIC_VICTORY","n":"Undefeated","d":"Beat the game in Classic Mode.","i":"classic_ribbon_default"},{"k":"_10_RIBBONS","n":"Pokémon League Champion","d":"","i":"common_ribbon"},{"k":"_25_RIBBONS","n":"Great League Champion","d":"","i":"great_ribbon"},{"k":"_50_RIBBONS","n":"Ultra League Champion","d":"","i":"ultra_ribbon"},{"k":"_75_RIBBONS","n":"Rogue League Champion","d":"","i":"rogue_ribbon"},{"k":"_100_RIBBONS","n":"Master League Champion","d":"","i":"master_ribbon"},{"k":"_10K_MONEY","n":"Money Haver","d":"","i":"nugget"},{"k":"_100K_MONEY","n":"Rich","d":"","i":"big_nugget"},{"k":"_1M_MONEY","n":"Millionaire","d":"","i":"relic_gold"},{"k":"_10M_MONEY","n":"One Percenter","d":"","i":"coin_case"},{"k":"_250_DMG","n":"Hard Hitter","d":"","i":"lucky_punch"},{"k":"_1000_DMG","n":"Harder Hitter","d":"","i":"lucky_punch_great"},{"k":"_2500_DMG","n":"That’s a Lotta Damage!","d":"","i":"lucky_punch_ultra"},{"k":"_10000_DMG","n":"One Punch Man","d":"","i":"lucky_punch_master"},{"k":"_250_HEAL","n":"Novice Healer","d":"","i":"potion"},{"k":"_1000_HEAL","n":"Big Healer","d":"","i":"super_potion"},{"k":"_2500_HEAL","n":"Cleric","d":"","i":"hyper_potion"},{"k":"_10000_HEAL","n":"Recovery Master","d":"","i":"max_potion"},{"k":"LV_100","n":"But Wait, There’s More!","d":"","i":"rare_candy"},{"k":"LV_250","n":"Elite","d":"","i":"rarer_candy"},{"k":"LV_1000","n":"To Go Even Further Beyond","d":"","i":"candy_jar"},{"k":"TRANSFER_MAX_STAT_STAGE","n":"Teamwork!","d":"Baton Pass to another party member with at least one stat stage maxed out.","i":"baton"},{"k":"MAX_FRIENDSHIP","n":"Friendmaxxing","d":"Reach max friendship on a Pokémon.","i":"ribbon_friendship"},{"k":"MEGA_EVOLVE","n":"Beyond Evolution!","d":"Mega evolve a Pokémon.","i":"mega_bracelet"},{"k":"GIGANTAMAX","n":"Giga-Sized Power!","d":"Gigantamax a Pokémon.","i":"dynamax_band"},{"k":"TERASTALLIZE","n":"STAB Enthusiast","d":"Terastallize a Pokémon.","i":"tera_orb"},{"k":"STELLAR_TERASTALLIZE","n":"The Hidden Type","d":"Stellar Terastallize a Pokémon.","i":"stellar_tera_shard"},{"k":"SPLICE","n":"Infinite Fusion","d":"Splice two Pokémon together with DNA Splicers.","i":"dna_splicers"},{"k":"MINI_BLACK_HOLE","n":"A Hole Lot of Items","d":"Acquire a Mini Black Hole.","i":"mini_black_hole"},{"k":"HIDDEN_ABILITY","n":"Hidden Potential","d":"Catch a Pokémon with its hidden ability.","i":"ability_charm"},{"k":"PERFECT_IVS","n":"Certificate of Authenticity","d":"Get perfect IVs on a Pokémon.","i":"blunder_policy"},{"k":"SEE_SHINY","n":"Shiny","d":"Find a shiny Pokémon in the wild.","i":"pb_gold"},{"k":"SHINY_PARTY","n":"That’s Dedication","d":"Have a full party of shiny Pokémon.","i":"shiny_charm"},{"k":"CATCH_SUB_LEGENDARY","n":"(Sub-)Legendary","d":"Catch a Sub-Legendary Pokémon.","i":"rb"},{"k":"CATCH_MYTHICAL","n":"Mythical","d":"Catch a Mythical Pokémon.","i":"strange_ball"},{"k":"CATCH_LEGENDARY","n":"Legendary","d":"Catch a Legendary Pokémon.","i":"mb"},{"k":"HATCH_SUB_LEGENDARY","n":"Sub-Legendary Egg","d":"Hatch a Sub-Legendary Pokémon from an Egg.","i":"epic_egg"},{"k":"HATCH_MYTHICAL","n":"Mythical Egg","d":"Hatch a Mythical Pokémon from an Egg.","i":"manaphy_egg"},{"k":"HATCH_LEGENDARY","n":"Legendary Egg","d":"Hatch a Legendary Pokémon from an Egg.","i":"legendary_egg"},{"k":"HATCH_SHINY","n":"Shiny Egg","d":"Hatch a shiny Pokémon from an Egg.","i":"rogue_egg"},{"k":"DAILY_VICTORY","n":"A Run a Day…","d":"Complete a Daily Run.","i":"calendar"},{"k":"FRESH_START","n":"First Try!","d":"Complete the Fresh Start: Full Reset challenge.","i":"fresh_start_ribbon"},{"k":"NUZLOCKE","n":"Nuzlocke Complete!","d":"Complete the game with any Fresh Start challenge, Hardcore challenge, and the Limited Catch challenge all active.","i":"leaf_stone"},{"k":"INVERSE_BATTLE","n":"Mirror rorriM","d":"Complete the Inverse Battle challenge.\n.egnellahc elttaB esrevnI eht etelpmoC","i":"inverse_ribbon"},{"k":"FLIP_STATS","n":"Equivalent Exchange","d":"Complete the Flip Stat challenge.","i":"flip_stats_ribbon"},{"k":"MONO_GEN_ONE_VICTORY","n":"The Original Rival","d":"Complete the Mono Gen: One challenge.","i":"ribbon_gen1"},{"k":"MONO_GEN_TWO_VICTORY","n":"Generation 1.5","d":"Complete the Mono Gen: Two challenge.","i":"ribbon_gen2"},{"k":"MONO_GEN_THREE_VICTORY","n":"Too much water?","d":"Complete the Mono Gen: Three challenge.","i":"ribbon_gen3"},{"k":"MONO_GEN_FOUR_VICTORY","n":"Is she really the hardest?","d":"Complete the Mono Gen: Four challenge.","i":"ribbon_gen4"},{"k":"MONO_GEN_FIVE_VICTORY","n":"All Original","d":"Complete the Mono Gen: Five challenge.","i":"ribbon_gen5"},{"k":"MONO_GEN_SIX_VICTORY","n":"Almost Royalty","d":"Complete the Mono Gen: Six challenge.","i":"ribbon_gen6"},{"k":"MONO_GEN_SEVEN_VICTORY","n":"Only Technically","d":"Complete the Mono Gen: Seven challenge.","i":"ribbon_gen7"},{"k":"MONO_GEN_EIGHT_VICTORY","n":"A Champion Time!","d":"Complete the Mono Gen: Eight challenge.","i":"ribbon_gen8"},{"k":"MONO_GEN_NINE_VICTORY","n":"She was going easy on you","d":"Complete the Mono Gen: Nine challenge.","i":"ribbon_gen9"},{"k":"MONO_NORMAL","n":"Extra Ordinary","d":"","i":"ribbon_normal"},{"k":"MONO_FIGHTING","n":"I Know Kung Fu!","d":"","i":"ribbon_fighting"},{"k":"MONO_FLYING","n":"Some Angry Birds!","d":"","i":"ribbon_flying"},{"k":"MONO_POISON","n":"Kanto’s Favorite","d":"","i":"ribbon_poison"},{"k":"MONO_GROUND","n":"Forecast: Earthquakes","d":"","i":"ribbon_ground"},{"k":"MONO_ROCK","n":"Brock Hard","d":"","i":"ribbon_rock"},{"k":"MONO_BUG","n":"You Like Jazz?","d":"","i":"ribbon_bug"},{"k":"MONO_GHOST","n":"Who You Gonna Call?","d":"","i":"ribbon_ghost"},{"k":"MONO_STEEL","n":"Iron Giants","d":"","i":"ribbon_steel"},{"k":"MONO_FIRE","n":"I Cast Fireball!","d":"","i":"ribbon_fire"},{"k":"MONO_WATER","n":"When It Rains, It Pours","d":"","i":"ribbon_water"},{"k":"MONO_GRASS","n":"Can’t Touch This","d":"","i":"ribbon_grass"},{"k":"MONO_ELECTRIC","n":"Aim For The Horn!","d":"","i":"ribbon_electric"},{"k":"MONO_PSYCHIC","n":"Big Brain Energy","d":"","i":"ribbon_psychic"},{"k":"MONO_ICE","n":"Walking On Thin Ice","d":"","i":"ribbon_ice"},{"k":"MONO_DRAGON","n":"Pseudo-Legend Club","d":"","i":"ribbon_dragon"},{"k":"MONO_DARK","n":"It’s Just A Phase!","d":"","i":"ribbon_dark"},{"k":"MONO_FAIRY","n":"Hey! Listen!","d":"","i":"ribbon_fairy"},{"k":"PASSIVES_CHALLENGE","n":"Passive Mastery","d":"Complete the Active Passives challenge.","i":"ability_capsule"},{"k":"UNEVOLVED_CLASSIC_VICTORY","n":"Bring Your Child To Work Day","d":"Beat the game in Classic Mode with at least one unevolved party member.","i":"eviolite"},{"k":"FLIP_INVERSE","n":"A Distorted World","d":"Complete the Inverse challenge at the same time as the Flip Stat challenge.","i":"inverse"},{"k":"BREEDERS_IN_SPACE","n":"Breeders in Space!","d":"Beat a Pokémon Breeder or the Expert Pokémon Breeder in the Space Biome.","i":"moon_stone"}],"defaultStarters":[1,4,7,152,155,158,252,255,258,387,390,393,495,498,501,650,653,656,722,725,728,810,813,816,906,909,912]};

  // ---------------------------------------------------------------------------
  // Constants extracted from the upstream repo
  // ---------------------------------------------------------------------------
  var CFG = {
    uiVersion: "1.3.1",
    apiBase: "https://api.pokerogue.net",
    cookieName: "pokerogue_sessionId",
    clientVersion: (typeof window !== "undefined" && window.PGE_CLIENT_VERSION) || "1.12.2",
    maxCandy: 9999,
    valueReductionMax: 2,
    allNatures: (1 << 26) - 2 // bits 1..25 = every nature
  };

  // DexAttr bits (src/enums/dex-attr.ts)
  var DEX = {
    NON_SHINY: 1,
    SHINY: 2,
    MALE: 4,
    FEMALE: 8,
    DEFAULT_VARIANT: 16,
    VARIANT_2: 32,
    VARIANT_3: 64,
    DEFAULT_FORM: 128
  };
  var BASE_ATTR = DEX.NON_SHINY | DEX.MALE | DEX.FEMALE | DEX.DEFAULT_VARIANT | DEX.DEFAULT_FORM; // 157
  var ALL_SHINY = 255; // every gender / variant / shiny bit, form 0

  var ABILITY_BITS = { "Ability 1": 1, "Ability 2": 2, "Hidden": 4 };

  var BIOMES = [
    [0, "Town"], [1, "Plains"], [2, "Grass"], [3, "Tall Grass"], [4, "Metropolis"],
    [5, "Forest"], [6, "Sea"], [7, "Swamp"], [8, "Beach"], [9, "Lake"], [10, "Seabed"],
    [11, "Mountain"], [12, "Badlands"], [13, "Cave"], [14, "Desert"], [15, "Ice Cave"],
    [16, "Meadow"], [17, "Power Plant"], [18, "Volcano"], [19, "Graveyard"], [20, "Dojo"],
    [21, "Factory"], [22, "Ruins"], [23, "Wasteland"], [24, "Abyss"], [25, "Space"],
    [26, "Construction Site"], [27, "Jungle"], [28, "Fairy Cave"], [29, "Temple"],
    [30, "Slum"], [31, "Snowy Forest"], [40, "Island"], [41, "Laboratory"], [50, "End"]
  ];

  var NATURES = [
    "Hardy", "Lonely", "Brave", "Adamant", "Naughty", "Bold", "Docile", "Relaxed",
    "Impish", "Lax", "Timid", "Hasty", "Serious", "Jolly", "Naive", "Modest", "Mild",
    "Quiet", "Bashful", "Rash", "Calm", "Gentle", "Sassy", "Careful", "Quirky"
  ];

  var STATUSES = ["None", "Poison", "Toxic", "Paralysis", "Sleep", "Freeze", "Burn", "Faint"];

  var GAME_MODES = [[0, "Classic"], [1, "Endless"], [2, "Spliced Endless"], [3, "Daily"], [4, "Challenge"]];

  var VOUCHERS = ["Regular", "Plus", "Premium", "Golden"];
  // Icon file names the game uses for each voucher tier (src/system/voucher.ts)
  var VOUCHER_ICONS = ["coupon", "pair_of_tickets", "mystic_ticket", "golden_mystic_ticket"];

  var STAT_FIELDS = [
    "playTime", "battles", "classicSessionsPlayed", "sessionsWon", "ribbonsOwned",
    "dailyRunSessionsPlayed", "dailyRunSessionsWon", "endlessSessionsPlayed",
    "highestEndlessWave", "highestLevel", "highestMoney", "highestDamage", "highestHeal",
    "pokemonSeen", "pokemonDefeated", "pokemonCaught", "pokemonHatched",
    "subLegendaryPokemonSeen", "subLegendaryPokemonCaught", "subLegendaryPokemonHatched",
    "legendaryPokemonSeen", "legendaryPokemonCaught", "legendaryPokemonHatched",
    "mythicalPokemonSeen", "mythicalPokemonCaught", "mythicalPokemonHatched",
    "shinyPokemonSeen", "shinyPokemonCaught", "shinyPokemonHatched", "pokemonFused",
    "trainersDefeated", "eggsPulled", "rareEggsPulled", "epicEggsPulled",
    "legendaryEggsPulled", "manaphyEggsPulled"
  ];

  var STAT_LABELS = {
    playTime: "Play time (s)", battles: "Battles", classicSessionsPlayed: "Classic runs",
    sessionsWon: "Runs won", ribbonsOwned: "Ribbons owned", dailyRunSessionsPlayed: "Daily runs",
    dailyRunSessionsWon: "Daily wins", endlessSessionsPlayed: "Endless runs",
    highestEndlessWave: "Best endless wave", highestLevel: "Highest level", highestMoney: "Most money",
    highestDamage: "Most damage", highestHeal: "Most healing", pokemonSeen: "Pokémon seen",
    pokemonDefeated: "Pokémon defeated", pokemonCaught: "Pokémon caught", pokemonHatched: "Pokémon hatched",
    subLegendaryPokemonSeen: "Sub-legend seen", subLegendaryPokemonCaught: "Sub-legend caught",
    subLegendaryPokemonHatched: "Sub-legend hatched", legendaryPokemonSeen: "Legendary seen",
    legendaryPokemonCaught: "Legendary caught", legendaryPokemonHatched: "Legendary hatched",
    mythicalPokemonSeen: "Mythical seen", mythicalPokemonCaught: "Mythical caught",
    mythicalPokemonHatched: "Mythical hatched", shinyPokemonSeen: "Shiny seen",
    shinyPokemonCaught: "Shiny caught", shinyPokemonHatched: "Shiny hatched", pokemonFused: "Pokémon fused",
    trainersDefeated: "Trainers beaten", eggsPulled: "Eggs pulled", rareEggsPulled: "Rare eggs",
    epicEggsPulled: "Epic eggs", legendaryEggsPulled: "Legendary eggs", manaphyEggsPulled: "Manaphy eggs"
  };

  var MOD_SUGGEST = [
    "SHINY_CHARM", "ABILITY_CHARM", "CANDY_JAR", "GOLDEN_PUNCH", "MULTI_LENS",
    "SOUL_DEW", "MEGA_BRACELET", "TERA_ORB", "AMULET_COIN", "LUCKY_EGG",
    "WIDE_LENS", "QUICK_CLAW", "EXP_SHARE", "SOOTHE_BELL", "SCOPE_LENS",
    "LEFTOVERS", "SHELL_BELL", "LIFE_ORB", "FOCUS_BAND", "KINGS_ROCK"
  ];

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  var state = {
    clientId: randId(32),
    account: null,
    slot: 0,
    system: null,
    session: null,
    snapshot: { system: null, session: null },
    dirty: { system: false, session: false },
    tab: "presets",
    speciesId: 1,
    speciesFilter: "",
    status: { msg: "Booting…", kind: "" },
    busy: false,
    serverVerification: null
  };

  var ctx = { game: null, scene: null };
  var ui = {};
  var capturedVersion = null; // learned from the game's own API calls, if any

  // Sniff the real PKR-Client-Version off the game's own savedata requests so we
  // stay correct after upstream version bumps.
  function installFetchSniffer() {
    if (window.__PGE_FETCH_SNIFF__) return;
    window.__PGE_FETCH_SNIFF__ = true;
    var orig = window.fetch;
    if (typeof orig !== "function") return;
    window.fetch = function (input, init) {
      try {
        var url = typeof input === "string" ? input : (input && input.url) || "";
        if (url.indexOf("api.pokerogue.net") >= 0 && init && init.headers) {
          var hh = init.headers, v = null;
          if (typeof hh.get === "function") v = hh.get("PKR-Client-Version");
          if (!v) {
            for (var k in hh) {
              if (String(k).toLowerCase() === "pkr-client-version") { v = hh[k]; break; }
            }
          }
          if (v) capturedVersion = v;
        }
      } catch (e) { /* ignore */ }
      return orig.apply(this, arguments);
    };
  }

  // ---------------------------------------------------------------------------
  // Tiny utilities
  // ---------------------------------------------------------------------------
  function randId(n) {
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    var s = "";
    for (var i = 0; i < n; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return s;
  }
  function deepClone(o) {
    if (o === null || o === undefined) return o;
    return JSON.parse(JSON.stringify(o));
  }
  function toBig(v) {
    if (typeof v === "bigint") return v;
    if (v === null || v === undefined || v === "") return 0n;
    try { return BigInt(v); } catch (e) { return 0n; }
  }
  // Match the game's serializer: <= 0x80000000 as number, else decimal string.
  function jsonBig(v) {
    var b = toBig(v);
    return b <= 2147483648n ? Number(b) : b.toString();
  }
  function clamp(n, lo, hi) {
    n = isFinite(n) ? n : lo;
    if (hi !== undefined && n > hi) n = hi;
    if (n < lo) n = lo;
    return n;
  }
  function nameOf(kind, id) {
    var map = kind === "species" ? PG_DATA.species : PG_DATA.moves;
    return map[String(id)] || ("#" + id);
  }
  function startsJson(t) {
    return typeof t === "string" && t.trim().charAt(0) === "{";
  }

  // The game ships its art on the same origin: images/pokemon/<id>.png,
  // images/pokemon/shiny/<id>.png, images/items/<name>.png. If the editor is
  // injected somewhere else, fall back to the live site.
  var ASSET_BASE = location.protocol === "http:" || location.protocol === "https:"
    ? location.origin
    : "https://pokerogue.net";
  function spriteSheetUrl(id, shiny, ext) {
    return ASSET_BASE + "/images/pokemon/" + (shiny ? "shiny/" : "") + id + "." + ext;
  }
  function itemIconUrl(icon) {
    return ASSET_BASE + "/images/items/" + icon + ".png";
  }

  // <id>.png is not one picture — it is a Phaser atlas of every animation frame
  // (Bulbasaur alone is 102 small frames on a 181x181 sheet). So read <id>.json,
  // take frame 0, and crop it to exactly its own rect: background-size/position
  // percentages keep the crop pixel-exact, and the crop box is sized to the
  // frame so no neighbouring frame can leak in at the edge.
  //
  // Shiny tiers, per getSpriteId() in src/data/pokemon-species.ts:
  //   tier 1 -> images/pokemon/shiny/<id>.png
  //   tier 2 -> images/pokemon/variant/<id>_2.png if it exists, else the normal
  //             sheet recoloured with images/pokemon/variant/<id>.json["1"]
  //   tier 3 -> same with _3 / ["2"]
  // The palette keys match the *normal* sheet (87-89% of its pixels), not the
  // shiny one, so the recolour base is <id>.png.
  var atlasCache = {};
  var variantCache = {};
  var variantAtlasCache = {};

  function atlasFrom(j, url) {
    var t = j && j.textures && j.textures[0];
    if (!t || !t.frames || !t.frames.length) throw new Error("empty atlas");
    var f = t.frames[0].frame;
    return { url: url, x: f.x, y: f.y, w: f.w, h: f.h, W: t.size.w, H: t.size.h };
  }

  function getSpriteAtlas(id, shiny) {
    var key = (shiny ? "s" : "") + id;
    if (atlasCache[key]) return atlasCache[key];
    atlasCache[key] = fetch(spriteSheetUrl(id, shiny, "json"))
      .then(function (r) { if (!r.ok) throw new Error("no atlas"); return r.json(); })
      .then(function (j) { return atlasFrom(j, spriteSheetUrl(id, shiny, "png")); })
      .catch(function () { return null; });
    return atlasCache[key];
  }

  /** Dedicated variant art, e.g. images/pokemon/variant/1007-apex-build_2.png */
  function getVariantAtlas(id, tier) {
    var key = id + "_" + tier;
    if (variantAtlasCache[key]) return variantAtlasCache[key];
    var base = ASSET_BASE + "/images/pokemon/variant/" + key;
    variantAtlasCache[key] = fetch(base + ".json")
      .then(function (r) { if (!r.ok) throw new Error("no variant art"); return r.json(); })
      .then(function (j) { return atlasFrom(j, base + ".png"); })
      .catch(function () { return null; });
    return variantAtlasCache[key];
  }

  function getVariantMap(id, tier) {
    if (!variantCache[id]) {
      variantCache[id] = fetch(ASSET_BASE + "/images/pokemon/variant/" + id + ".json")
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    }
    return variantCache[id].then(function (j) {
      var m = j && j[String(tier - 1)];
      return m || null;
    });
  }

  /** Atlas to draw + optional palette map. */
  function resolveSprite(id, tier) {
    if (tier === 0) {
      return getSpriteAtlas(id, false).then(function (a) { return a ? { atlas: a, map: null } : null; });
    }
    if (tier === 1) {
      return getSpriteAtlas(id, true).then(function (a) { return a ? { atlas: a, map: null } : null; });
    }
    return getVariantAtlas(id, tier).then(function (a) {
      if (a) return { atlas: a, map: null };
      return Promise.all([getSpriteAtlas(id, false), getVariantMap(id, tier)]).then(function (r) {
        if (r[0] && r[1]) return { atlas: r[0], map: r[1] };
        return getSpriteAtlas(id, true).then(function (sa) {
          return sa ? { atlas: sa, map: null } : null;
        });
      });
    });
  }

  function setSheetCrop(crop, atlas) {
    crop.style.backgroundImage = 'url("' + atlas.url + '")';
    crop.style.backgroundSize = (atlas.W / atlas.w) * 100 + "% " + (atlas.H / atlas.h) * 100 + "%";
    crop.style.backgroundPosition =
      (atlas.W === atlas.w ? 0 : (atlas.x / (atlas.w - atlas.W)) * 100) + "% " +
      (atlas.H === atlas.h ? 0 : (atlas.y / (atlas.h - atlas.H)) * 100) + "%";
  }

  /** Palette-swap the sheet's frame and return a data URL, or null. */
  function recolorFrame(atlas, map) {
    if (typeof window.CanvasRenderingContext2D === "undefined" || typeof Image === "undefined") {
      return Promise.resolve(null);
    }
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement("canvas");
          c.width = atlas.w;
          c.height = atlas.h;
          var ctx = c.getContext("2d");
          if (!ctx) { resolve(null); return; }
          ctx.drawImage(img, atlas.x, atlas.y, atlas.w, atlas.h, 0, 0, atlas.w, atlas.h);
          var data = ctx.getImageData(0, 0, atlas.w, atlas.h);
          var px = data.data;
          var lut = {};
          Object.keys(map).forEach(function (from) {
            var to = map[from];
            lut[parseInt(from, 16)] = [
              parseInt(to.slice(0, 2), 16),
              parseInt(to.slice(2, 4), 16),
              parseInt(to.slice(4, 6), 16)
            ];
          });
          for (var i = 0; i < px.length; i += 4) {
            if (!px[i + 3]) continue;
            var hit = lut[(px[i] << 16) | (px[i + 1] << 8) | px[i + 2]];
            if (hit) { px[i] = hit[0]; px[i + 1] = hit[1]; px[i + 2] = hit[2]; }
          }
          ctx.putImageData(data, 0, 0);
          resolve(c.toDataURL("image/png"));
        } catch (e) { resolve(null); }
      };
      img.onerror = function () { resolve(null); };
      img.src = atlas.url;
    });
  }

  /**
   * One sprite. `tier` 0 = normal, 1..3 = shiny tier. `size` must match the
   * CSS class width/height.
   */
  function spriteBox(id, cls, size, tier) {
    tier = tier || 0;
    var box = h("div", { class: cls + " pge-sheet-box", title: nameOf("species", id) });
    resolveSprite(id, tier).then(function (res) {
      if (!res) { box.classList.add("pge-sprite-off"); return; }
      var atlas = res.atlas;
      var k = Math.min(size / atlas.w, size / atlas.h);
      var crop = h("div", { class: "pge-sheet-crop" });
      crop.style.width = Math.floor(atlas.w * k) + "px";
      crop.style.height = Math.floor(atlas.h * k) + "px";

      if (!res.map) {
        setSheetCrop(crop, atlas);
        box.appendChild(crop);
        return;
      }
      recolorFrame(atlas, res.map).then(function (url) {
        if (url) {
          crop.style.backgroundImage = 'url("' + url + '")';
          crop.style.backgroundSize = "100% 100%";
        } else {
          setSheetCrop(crop, atlas); // no canvas — show the un-recoloured base
        }
        box.appendChild(crop);
      });
    });
    return box;
  }

  // ---------------------------------------------------------------------------
  // DOM helpers
  // ---------------------------------------------------------------------------
  function h(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        var v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === "class") n.className = v;
        else if (k === "text") n.textContent = v;
        else if (k === "html") n.innerHTML = v;
        else if (k === "style" && typeof v === "object") Object.assign(n.style, v);
        else if (k.slice(0, 2) === "on" && typeof v === "function") n.addEventListener(k.slice(2), v);
        else if (k === "value" || k === "checked" || k === "disabled" || k === "type" || k === "selected") n[k] = v;
        else n.setAttribute(k, v);
      }
    }
    for (var i = 2; i < arguments.length; i++) append(n, arguments[i]);
    return n;
  }
  function append(n, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { append(n, x); }); return; }
    if (c.nodeType) n.appendChild(c);
    else n.appendChild(document.createTextNode(String(c)));
  }

  function field(label, input) {
    return h("label", { class: "pge-field" }, h("span", { class: "pge-lbl", text: label }), input);
  }
  function numField(label, val, on, min, max) {
    var i = h("input", { type: "number", class: "pge-in", value: val });
    if (min !== undefined) i.min = min;
    if (max !== undefined) i.max = max;
    i.addEventListener("change", function () {
      var n = clamp(parseInt(i.value, 10) || 0, min || 0, max);
      i.value = n;
      on(n);
    });
    return field(label, i);
  }
  function textField(label, val, on) {
    var i = h("input", { type: "text", class: "pge-in", value: val === undefined || val === null ? "" : val });
    i.addEventListener("change", function () { on(i.value); });
    return field(label, i);
  }
  function checkField(label, val, on) {
    var i = h("input", { type: "checkbox", checked: !!val });
    i.addEventListener("change", function () { on(i.checked); });
    return h("label", { class: "pge-check" }, i, h("span", { text: label }));
  }
  function selectField(label, options, val, on) {
    var s = h("select", { class: "pge-in" });
    options.forEach(function (o) {
      var opt = h("option", { value: o[0], text: o[1] });
      if (String(o[0]) === String(val)) opt.selected = true;
      s.appendChild(opt);
    });
    s.addEventListener("change", function () { on(s.value); });
    return field(label, s);
  }
  function button(label, on, cls) {
    var b = h("button", { class: "pge-btn " + (cls || ""), type: "button", text: label });
    b.addEventListener("click", on);
    return b;
  }
  function card(title) {
    var n = h("div", { class: "pge-card" }, h("div", { class: "pge-card-t", text: title }));
    for (var i = 1; i < arguments.length; i++) append(n, arguments[i]);
    return n;
  }
  function grid(children) { return h("div", { class: "pge-grid" }, children); }

  // Delayed hover tooltips (native title= is instant; this waits a beat).
  var tipEl = null;
  function ensureTip() {
    if (tipEl) return tipEl;
    tipEl = h("div", { id: "pge-tip" });
    document.body.appendChild(tipEl);
    return tipEl;
  }
  function showTip(el, text) {
    var t = ensureTip();
    t.textContent = text;
    t.style.left = "0px"; t.style.top = "0px";
    t.classList.add("show");
    var r = el.getBoundingClientRect();
    var tr = t.getBoundingClientRect();
    var left = clamp(r.left, 8, Math.max(8, window.innerWidth - tr.width - 8));
    var top = r.bottom + 6;
    if (top + tr.height > window.innerHeight - 8) top = r.top - tr.height - 6;
    t.style.left = left + "px";
    t.style.top = Math.max(8, top) + "px";
  }
  function hideTip() { if (tipEl) tipEl.classList.remove("show"); }
  function withTip(el, text) {
    var timer = null;
    el.addEventListener("mouseenter", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { showTip(el, text); }, 900);
    });
    el.addEventListener("mouseleave", function () { clearTimeout(timer); hideTip(); });
    el.addEventListener("mousedown", function () { clearTimeout(timer); hideTip(); });
    return el;
  }

  // ---------------------------------------------------------------------------
  // Bitset helpers (attrs are stored as number | decimal string)
  // ---------------------------------------------------------------------------
  function bitOn(obj, key, bit) { return (toBig(obj[key]) & toBig(bit)) !== 0n; }
  function setBit(obj, key, bit, on) {
    var v = toBig(obj[key]);
    v = on ? (v | toBig(bit)) : (v & ~toBig(bit));
    obj[key] = jsonBig(v);
    mark("system");
  }

  // ---------------------------------------------------------------------------
  // Server API  (same calls the game makes)
  // ---------------------------------------------------------------------------
  function authCookie() {
    var parts = ("; " + document.cookie).split("; " + CFG.cookieName + "=");
    if (parts.length < 2) return "";
    var raw = parts[1].split(";")[0];
    try { return decodeURIComponent(raw); } catch (e) { return raw; }
  }

  async function api(path, method, body) {
    var headers = {
      "Authorization": authCookie(),
      "Content-Type": "application/json",
      "PKR-Client-Version": capturedVersion || CFG.clientVersion
    };
    var opts = { method: method || "GET", headers: headers, mode: "cors", cache: "no-store" };
    if (body !== undefined) opts.body = typeof body === "string" ? body : JSON.stringify(body);
    var r = await fetch(CFG.apiBase + path, opts);
    var text = await r.text();
    return { ok: r.ok, status: r.status, text: text };
  }

  async function getAccount() {
    var r = await api("/account/info");
    if (!r.ok) throw new Error("account/info " + r.status + " " + short(r.text));
    return JSON.parse(r.text);
  }

  async function getSystemData() {
    var r = await api("/savedata/system/get?clientSessionId=" + encodeURIComponent(state.clientId));
    if (r.ok && startsJson(r.text)) return JSON.parse(r.text);
    if (r.status === 404) return null;
    throw new Error("system/get " + r.status + " " + short(r.text));
  }

  async function getSessionData(slot) {
    var r = await api("/savedata/session/get?slot=" + slot + "&clientSessionId=" + encodeURIComponent(state.clientId));
    if (r.ok && startsJson(r.text) && !/save does not exist/i.test(r.text)) return JSON.parse(r.text);
    return null;
  }

  function short(t) { return (t || "").replace(/\s+/g, " ").slice(0, 120); }

  // ---------------------------------------------------------------------------
  // Live scene discovery (best effort — Phaser 4 exposes no global registry)
  // ---------------------------------------------------------------------------
  function looksLikeGame(o) {
    return !!o && typeof o === "object" && o.scene && Array.isArray(o.scene.scenes) && o.config;
  }
  function findGame() {
    try {
      if (window.Phaser) {
        var P = window.Phaser;
        if (P.GAMES && P.GAMES[0]) return P.GAMES[0];
      }
    } catch (e) { /* ignore */ }

    var keys = ["game", "phaserGame", "phaser", "__PHASER_GAME__", "__game", "gameInstance"];
    for (var i = 0; i < keys.length; i++) {
      try { if (looksLikeGame(window[keys[i]])) return window[keys[i]]; } catch (e) { /* ignore */ }
    }

    try {
      var names = Object.getOwnPropertyNames(window);
      for (var j = 0; j < names.length; j++) {
        try { if (looksLikeGame(window[names[j]])) return window[names[j]]; } catch (e) { /* ignore */ }
      }
    } catch (e) { /* ignore */ }

    try {
      var canvases = document.querySelectorAll("canvas");
      for (var c = 0; c < canvases.length; c++) {
        var cv = canvases[c];
        var props = ["game", "__game", "__phaser", "phaser"];
        for (var p = 0; p < props.length; p++) {
          if (looksLikeGame(cv[props[p]])) return cv[props[p]];
        }
      }
      var el = document.getElementById("app");
      if (el) {
        for (var q = 0; q < props.length; q++) {
          if (looksLikeGame(el[props[q]])) return el[props[q]];
        }
      }
    } catch (e) { /* ignore */ }
    return null;
  }
  function findBattleScene(game) {
    if (!game) return null;
    try {
      var scenes = (game.scene && game.scene.scenes) || [];
      for (var i = 0; i < scenes.length; i++) {
        var s = scenes[i];
        if (s && s.gameData && (s.currentBattle || s.arena)) return s;
      }
      var keys = game.scene && game.scene.keys;
      if (keys) {
        for (var k in keys) {
          var sc = keys[k];
          if (sc && sc.gameData) return sc;
        }
      }
    } catch (e) { /* ignore */ }
    return null;
  }
  function hookScene() {
    ctx.game = findGame();
    ctx.scene = findBattleScene(ctx.game);
    // Prefer the live game's own version string for the PKR-Client-Version header.
    try {
      var gv = (ctx.scene && ctx.scene.game && ctx.scene.game.config && ctx.scene.game.config.gameVersion) ||
        (ctx.game && ctx.game.config && ctx.game.config.gameVersion);
      if (typeof gv === "string" && /^\d+\.\d+\.\d+/.test(gv)) CFG.clientVersion = gv;
    } catch (e) { /* ignore */ }
    return !!ctx.scene;
  }

  // ---------------------------------------------------------------------------
  // Boot / load
  // ---------------------------------------------------------------------------
  async function boot() {
    hookScene();

    if (!authCookie()) {
      setStatus("Not logged in — no '" + CFG.cookieName + "' cookie found. Log in on pokerogue.net, then press Re-scan.", "warn");
      render();
      return;
    }

    setStatus("Loading server save…", "work");
    render();
    try {
      state.account = await getAccount();
      state.slot = Math.max(0, parseInt(state.account.lastSessionSlot, 10) || 0);
      state.system = await getSystemData();
      if (!state.system) throw new Error("No system save returned (new account or 404).");
      state.session = await getSessionData(state.slot);
      snapshot();
      setStatus(
        "Loaded " + (state.account.username || "account") +
        (state.session ? " — session slot " + state.slot : " — no active run") +
        (ctx.scene ? " — live scene hooked" : " — API mode"),
        "ok"
      );
    } catch (e) {
      setStatus("Load failed: " + e.message, "err");
    }
    render();
  }

  function snapshot() {
    state.snapshot.system = deepClone(state.system);
    state.snapshot.session = deepClone(state.session);
    state.dirty.system = false;
    state.dirty.session = false;
  }

  function revert() {
    if (!state.snapshot.system) { setStatus("No snapshot captured yet.", "warn"); return; }
    state.system = deepClone(state.snapshot.system);
    state.session = deepClone(state.snapshot.session);
    state.dirty.system = false;
    state.dirty.session = false;
    setStatus("Reverted to the snapshot captured at load.", "ok");
    render();
  }

  // ---------------------------------------------------------------------------
  // Sync
  // ---------------------------------------------------------------------------
  function pushSystemToScene() {
    var gd = ctx.scene.gameData;
    var sys = deepClone(state.system);
    var dex = sys.dexData || {};
    for (var k in dex) {
      if (!Object.prototype.hasOwnProperty.call(dex, k)) continue;
      var e = dex[k] || {};
      e.seenAttr = toBig(e.seenAttr);
      e.caughtAttr = toBig(e.caughtAttr);
      // ensure every starter has a dex entry (client validation requirement)
      if (!dex[k]) dex[k] = e;
    }
    gd.dexData = dex;
    gd.starterData = sys.starterData;
    gd.gameStats = sys.gameStats;
    gd.unlocks = sys.unlocks;
    gd.achvUnlocks = sys.achvUnlocks;
    gd.voucherUnlocks = sys.voucherUnlocks;
    gd.voucherCounts = sys.voucherCounts;
    gd.eggs = sys.eggs;
    gd.eggPity = sys.eggPity;
    gd.unlockPity = sys.unlockPity;
  }

  async function saveAndSync() {
    if (state.busy) return;
    if (!state.system) { setStatus("No system data loaded.", "warn"); return; }
    state.busy = true;
    setStatus("Saving…", "work");
    render();

    var usedEngine = false;
    try {
      // Session edits can only be applied safely through the API (the engine
      // rebuilds session data from the live scene, ignoring our JSON edits).
      if (ctx.scene && ctx.scene.gameData && typeof ctx.scene.gameData.saveAll === "function" && !state.dirty.session) {
        try {
          pushSystemToScene();
          var ok = await ctx.scene.gameData.saveAll(true, true);
          usedEngine = true;
          setStatus(ok ? "Saved through the game engine (saveAll)." : "Engine save returned false — check the console.", ok ? "ok" : "warn");
        } catch (e) {
          console.warn("[PGE] engine save failed, falling back to API:", e);
          usedEngine = false;
        }
      }

      if (!usedEngine) {
        var res;
        if (state.session) {
          res = await api("/savedata/updateall", "POST", {
            system: state.system,
            session: state.session,
            sessionSlotId: state.slot,
            clientSessionId: state.clientId
          });
        } else {
          res = await api("/savedata/system/update?clientSessionId=" + encodeURIComponent(state.clientId), "POST", state.system);
        }
        var body = (res.text || "").trim();
        if (res.ok && !body) {
          setStatus("Server accepted the save (HTTP " + res.status + ").", "ok");
        } else if (res.ok) {
          setStatus("Server said: " + short(body), "warn");
        } else {
          setStatus("Server rejected (" + res.status + "): " + short(body), "err");
        }
      }

      state.dirty.system = false;
      state.dirty.session = false;
      render();

      // Ask the server whether it considers the system data valid.
      await verifyServer(true);
    } catch (e) {
      setStatus("Sync error: " + e.message, "err");
    }
    state.busy = false;
    render();
  }

  async function verifyServer(silent) {
    try {
      var r = await api("/savedata/system/verify?clientSessionId=" + encodeURIComponent(state.clientId));
      if (!r.ok) {
        if (!silent) setStatus("Verify failed (HTTP " + r.status + ").", "err");
        return;
      }
      var j = JSON.parse(r.text);
      state.serverVerification = { valid: !!j.valid, systemData: j.systemData || null, at: Date.now() };
      if (j.valid) {
        if (!silent) setStatus("Server verify: system data is VALID.", "ok");
      } else {
        setStatus("Server verify: INVALID — the server returned its own authoritative copy. Use Raw JSON → Load server version.", "err");
      }
      render();
    } catch (e) {
      if (!silent) setStatus("Verify error: " + e.message, "err");
    }
  }

  function loadServerVersion() {
    if (!state.serverVerification || !state.serverVerification.systemData) return;
    state.system = deepClone(state.serverVerification.systemData);
    state.dirty.system = true;
    setStatus("Loaded the server's authoritative system data into the editor.", "warn");
    render();
  }

  // ---------------------------------------------------------------------------
  // Preset operations
  // ---------------------------------------------------------------------------
  function findRibbonsShape() {
    var dex = state.system.dexData || {};
    for (var k in dex) {
      if (dex[k] && dex[k].ribbons) return deepClone(dex[k].ribbons);
    }
    return { payload: 0 };
  }

  function unlockAllStarters(candy) {
    if (!state.system) return;
    var sys = state.system;
    sys.dexData = sys.dexData || {};
    sys.starterData = sys.starterData || {};
    var ribbons = findRibbonsShape();

    Object.keys(sys.dexData).forEach(function (k) {
      var e = sys.dexData[k] || {};
      e.seenAttr = ALL_SHINY;
      e.caughtAttr = ALL_SHINY;
      e.natureAttr = CFG.allNatures;
      e.ivs = [31, 31, 31, 31, 31, 31];
      e.seenCount = Math.max(1, parseInt(e.seenCount, 10) || 0);
      e.caughtCount = Math.max(1, parseInt(e.caughtCount, 10) || 0);
      e.hatchedCount = Math.max(1, parseInt(e.hatchedCount, 10) || 0);
      if (!e.ribbons) e.ribbons = deepClone(ribbons);
      sys.dexData[k] = e;
    });

    Object.keys(sys.starterData).forEach(function (k) {
      var s = sys.starterData[k] || {};
      if (s.moveset === undefined) s.moveset = null;
      s.eggMoves = 15; // all four egg moves
      s.candyCount = clamp(parseInt(candy, 10) || 0, 0, CFG.maxCandy);
      s.friendship = 255;
      s.abilityAttr = 7; // ability 1 + 2 + hidden
      s.passiveAttr = 1;
      s.valueReduction = CFG.valueReductionMax;
      s.classicWinCount = Math.max(0, parseInt(s.classicWinCount, 10) || 0);
      s.pity = s.pity || [0, 0];
      sys.starterData[k] = s;
    });

    // Fill any dex entries that do not exist yet so validation can never trip.
    Object.keys(sys.starterData).forEach(function (k) {
      if (!sys.dexData[k]) {
        sys.dexData[k] = {
          seenAttr: ALL_SHINY, caughtAttr: ALL_SHINY, natureAttr: CFG.allNatures,
          seenCount: 1, caughtCount: 1, hatchedCount: 1,
          ivs: [31, 31, 31, 31, 31, 31], ribbons: deepClone(ribbons)
        };
      }
    });

    mark("system");
    setStatus("Unlocked " + Object.keys(sys.dexData).length + " species and " + Object.keys(sys.starterData).length + " starters.", "ok");
    render();
  }

  function unlockModesAndAchv() {
    if (!state.system) return;
    var sys = state.system;
    sys.unlocks = sys.unlocks || {};
    [0, 1, 2, 3].forEach(function (i) { sys.unlocks[i] = true; }); // ENDLESS, MINI_BLACK_HOLE, SPLICED, EVIOLITE
    sys.achvUnlocks = sys.achvUnlocks || {};
    var t = Date.now();
    PG_DATA.achv.forEach(function (a) { sys.achvUnlocks[a.k] = t; });
    mark("system");
    setStatus("Unlocked all modes and " + PG_DATA.achv.length + " achievement keys.", "ok");
    render();
  }

  function hatchAllEggs() {
    if (!state.system) return;
    var eggs = state.system.eggs || [];
    eggs.forEach(function (e) { e.hatchWaves = 1; });
    mark("system");
    setStatus("Set " + eggs.length + " egg(s) to 1 wave remaining.", "ok");
    render();
  }

  /**
   * Rebuild system data to look like a brand-new account: default starters
   * only, no achievements/unlocks/vouchers/eggs/stats. Identity fields are kept.
   */
  function cleanSlate() {
    if (!state.system) return;
    var sys = state.system;
    var ribbons = findRibbonsShape();
    var defaults = PG_DATA.defaultStarters || [];

    var blankDex = function (iv) {
      return {
        seenAttr: 0, caughtAttr: 0, natureAttr: 0, seenCount: 0, caughtCount: 0,
        hatchedCount: 0, ivs: [iv, iv, iv, iv, iv, iv], ribbons: deepClone(ribbons)
      };
    };
    var blankStarter = function () {
      return {
        moveset: null, eggMoves: 0, candyCount: 0, friendship: 0, abilityAttr: 0,
        passiveAttr: 0, valueReduction: 0, classicWinCount: 0, pity: [0, 0]
      };
    };

    var dex = {};
    // Seed every known species, like initDexData() does, then keep any extras.
    Object.keys(PG_DATA.species || {}).forEach(function (k) { dex[k] = blankDex(0); });
    Object.keys(sys.dexData || {}).forEach(function (k) { if (!dex[k]) dex[k] = blankDex(0); });
    var starter = {};
    Object.keys(sys.starterData || {}).forEach(function (k) { starter[k] = blankStarter(); });

    defaults.forEach(function (id) {
      var key = String(id);
      if (!dex[key]) dex[key] = blankDex(15);
      var e = dex[key];
      e.seenAttr = BASE_ATTR;
      e.caughtAttr = BASE_ATTR;
      e.natureAttr = 1 << 1; // Hardy — a neutral nature, matching a fresh save's shape
      e.ivs = [15, 15, 15, 15, 15, 15];
      e.seenCount = 0; e.caughtCount = 0; e.hatchedCount = 0;

      if (!starter[key]) starter[key] = blankStarter();
      starter[key].abilityAttr = 1; // ABILITY_1, as initStarterData does
    });

    sys.dexData = dex;
    sys.starterData = starter;
    // A fresh save still carries every GameStats key (see GameStats in
    // src/system/game-stats.ts). An empty object makes the server reject the
    // sync with "no playtime found".
    var stats = {};
    STAT_FIELDS.forEach(function (k) { stats[k] = 0; });
    sys.gameStats = stats;
    sys.unlocks = {};
    sys.achvUnlocks = {};
    sys.voucherUnlocks = {};
    sys.voucherCounts = { "0": 0, "1": 0, "2": 0, "3": 0 };
    sys.eggs = [];
    sys.eggPity = [0, 0];
    sys.unlockPity = [0, 0];
    sys.timestamp = Date.now();
    // trainerId / secretId / gender / gameVersion / appliedMigrators are kept.

    mark("system");
    setStatus("Clean slate applied in memory (" + defaults.length + " default starters). Save & Sync to commit; Revert to snapshot undoes it.", "warn");
    render();
  }

  // ---------------------------------------------------------------------------
  // Mark / status
  // ---------------------------------------------------------------------------
  function mark(which) {
    state.dirty[which] = true;
    updateDirtyBadge();
  }
  function setStatus(msg, kind) {
    state.status = { msg: msg, kind: kind || "" };
    if (ui.status) {
      ui.status.textContent = msg;
      ui.status.className = "pge-status " + (kind || "");
    }
  }
  function updateDirtyBadge() {
    if (!ui.dirty) return;
    var any = state.dirty.system || state.dirty.session;
    ui.dirty.textContent = any ? "● unsaved" : "saved";
    ui.dirty.className = "pge-dirty" + (any ? " on" : "");
  }

  // ---------------------------------------------------------------------------
  // UI construction
  // ---------------------------------------------------------------------------
  var TABS = [
    ["presets", "Presets"],
    ["dex", "Dex / Starters"],
    ["items", "Vouchers / Eggs / Stats"],
    ["achv", "Achievements"],
    ["run", "Live Run"]
  ];

  function injectCss() {
    if (document.getElementById("pge-css")) return;
    var css = "" +
      "#pge-panel{position:fixed;top:60px;left:60px;width:560px;max-width:calc(100vw - 20px);max-height:84vh;z-index:999999;" +
      "display:flex;flex-direction:column;background:#14161c;color:#e7e9ee;border:1px solid #2c3040;border-radius:10px;" +
      "box-shadow:0 18px 60px rgba(0,0,0,.6);font:12px/1.45 ui-monospace,Consolas,Menlo,monospace;overflow:hidden}" +
      "#pge-panel.pge-hidden{display:none}" +
      "#pge-panel.pge-collapsed .pge-tabs,#pge-panel.pge-collapsed .pge-body{display:none}" +
      ".pge-header{padding:8px 10px 6px;background:linear-gradient(180deg,#1d2130,#171a23);cursor:move;user-select:none;border-bottom:1px solid #2c3040}" +
      ".pge-title{display:flex;align-items:center;gap:8px;font-weight:700;letter-spacing:.3px}" +
      ".pge-title .pge-logo{color:#ff5a6e}.pge-title .pge-v{color:#7d8599;font-weight:400}" +
      ".pge-title .pge-spacer{flex:1}" +
      ".pge-hbtn{background:#232838;border:1px solid #333a4e;color:#cfd4e2;border-radius:6px;padding:1px 7px;cursor:pointer;font:inherit}" +
      ".pge-hbtn:hover{background:#2c3346}" +
      ".pge-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}" +
      ".pge-btn{background:#262c3d;border:1px solid #3a4258;color:#dde2ee;border-radius:6px;padding:4px 9px;cursor:pointer;font:inherit}" +
      ".pge-btn:hover{background:#313951}" +
      ".pge-btn.primary{background:#2f6bff;border-color:#2f6bff;color:#fff}.pge-btn.primary:hover{background:#3f79ff}" +
      ".pge-btn.warn{background:#5a3a12;border-color:#7a521c;color:#ffd88a}" +
      ".pge-btn:disabled{opacity:.45;cursor:not-allowed}" +
      ".pge-status{margin-top:7px;padding:5px 7px;border-radius:6px;background:#1b1f2b;border:1px solid #2b3245;color:#9aa3b8;min-height:18px}" +
      ".pge-status.ok{color:#7ee0a0;border-color:#245c3c;background:#132219}" +
      ".pge-status.warn{color:#ffd88a;border-color:#5c4a1e;background:#221d0f}" +
      ".pge-status.err{color:#ff9aa6;border-color:#5c2430;background:#221012}" +
      ".pge-status.work{color:#8fbcff;border-color:#24406b;background:#101827}" +
      ".pge-dirty{font-size:11px;color:#5f6779;margin-left:6px}.pge-dirty.on{color:#ffd88a}" +
      ".pge-tabs{display:flex;flex-wrap:wrap;gap:2px;padding:0 4px;background:#101219;border-bottom:1px solid #2c3040}" +
      ".pge-tab{background:none;border:none;color:#8a92a8;padding:7px 6px;cursor:pointer;font:inherit;font-size:11px;border-bottom:2px solid transparent;white-space:nowrap}" +
      ".pge-tab:hover{color:#c9d0e2}.pge-tab.active{color:#fff;border-bottom-color:#2f6bff}" +
      ".pge-body{padding:10px;overflow-y:auto;overflow-x:hidden}" +
      ".pge-card{border:1px solid #2b3245;border-radius:8px;padding:9px;margin-bottom:9px;background:#171b25}" +
      ".pge-card-t{font-weight:700;color:#cfd6ea;margin-bottom:7px}" +
      ".pge-note{color:#8a92a8;margin:4px 0 8px;font-size:11px}" +
      ".pge-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px}" +
      ".pge-field{display:flex;align-items:center;gap:6px;min-width:0}" +
      ".pge-lbl{color:#9aa3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1 1 auto;min-width:0}" +
      ".pge-field>.pge-in{flex:0 0 96px;width:96px}" +
      ".pge-in{box-sizing:border-box;background:#0e1118;border:1px solid #333a4e;color:#e7e9ee;border-radius:5px;padding:3px 6px;font:inherit;min-width:0;width:110px;max-width:100%}" +
      ".pge-in:focus{outline:1px solid #2f6bff;border-color:#2f6bff}" +
      ".pge-check{display:inline-flex;align-items:center;gap:5px;margin:2px 10px 2px 0;color:#c3cadb;cursor:pointer}" +
      ".pge-dex-bar{display:flex;gap:6px;margin-bottom:7px}" +
      ".pge-dex-bar .pge-in{flex:1;width:auto}" +
      ".pge-dex-cols{display:flex;gap:8px;min-height:260px}" +
      ".pge-dex-list{width:180px;max-height:420px;overflow:auto;border:1px solid #262c3d;border-radius:6px;background:#0f1219}" +
      ".pge-sp{display:flex;gap:6px;width:100%;text-align:left;background:none;border:none;border-bottom:1px solid #1b2030;color:#c3cadb;padding:4px 6px;cursor:pointer;font:inherit}" +
      ".pge-sp:hover{background:#1a2030}.pge-sp.active{background:#20304f;color:#fff}" +
      ".pge-sp-id{color:#6f7a96;width:46px;flex:none}.pge-sp-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".pge-dex-edit{flex:1;min-width:0;overflow:auto;max-height:420px;padding-right:2px}" +
      ".pge-sec{font-weight:700;color:#aab4cc;margin:9px 0 5px;border-top:1px solid #232838;padding-top:7px}" +
      ".pge-chips{display:flex;flex-wrap:wrap;gap:2px}" +
      ".pge-chip{background:#1d2333;border:1px solid #2f374d;border-radius:12px;padding:1px 8px;cursor:pointer;color:#9aa3b8;font:inherit;margin:1px}" +
      ".pge-chip.on{background:#243a63;border-color:#2f6bff;color:#dbe6ff}" +
      ".pge-party{border:1px solid #2b3245;border-radius:8px;padding:8px;margin-bottom:8px;background:#151924}" +
      ".pge-party-h{display:flex;align-items:center;gap:8px;margin-bottom:6px;color:#dfe5f5;font-weight:700}" +
      ".pge-move{display:flex;gap:5px;align-items:center;margin:3px 0}" +
      ".pge-move .pge-in{width:74px}.pge-move .pge-name{color:#8a92a8;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".pge-mods{display:flex;flex-direction:column;gap:4px}" +
      ".pge-mod{display:flex;gap:6px;align-items:center}" +
      ".pge-mod .pge-in{width:190px}.pge-mod .pge-in.n{width:64px}" +
      ".pge-rowbtns{display:flex;gap:6px;margin:6px 0;flex-wrap:wrap;align-items:center}" +
      ".pge-empty{color:#7d8599;padding:10px;text-align:center}" +
      ".pge-achv-list{max-height:380px;overflow-y:auto;border:1px solid #262c3d;border-radius:6px;background:#0f1219}" +
      ".pge-achv{display:flex;gap:7px;align-items:flex-start;border-bottom:1px solid #1b2030;padding:6px 7px}" +
      ".pge-achv:last-child{border-bottom:none}" +
      ".pge-achv-icon{width:24px;height:24px;flex:none;margin-top:1px;object-fit:contain;image-rendering:pixelated;background:#0b0e14;border:1px solid #232a3a;border-radius:5px;padding:1px}" +
      ".pge-achv-icon.pge-sprite-off{opacity:.15}" +
      ".pge-achv .pge-check{margin:1px 0 0;flex:none}" +
      ".pge-achv-txt{flex:1;min-width:0}" +
      ".pge-achv-name{color:#dfe5f5}" +
      ".pge-achv-desc{color:#8a92a8;font-size:11px;margin-top:2px}" +
      ".pge-achv-key{color:#5f6779;font-size:10px;flex:0 0 96px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right}" +
      ".pge-sp-head{display:flex;align-items:center;gap:10px;margin-bottom:8px}" +
      ".pge-sheet-box{display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;flex:none}" +
      ".pge-sheet-crop{flex:none;background-repeat:no-repeat;image-rendering:pixelated}" +
      ".pge-sprite{width:96px;height:96px;border:1px solid #2b3245;border-radius:8px;background:radial-gradient(circle at 50% 60%,#1c2733,#0d1017 72%)}" +
      ".pge-sprite-sm{width:52px;height:52px;border:1px solid #2b3245;border-radius:8px;background:#0d1017}" +
      ".pge-sprite-off{opacity:.15}" +
      ".pge-sp-meta{flex:1;min-width:0}" +
      ".pge-sp-name{color:#eef2fb;font-weight:700;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".pge-sp-sub{color:#8a92a8;font-size:11px;margin-top:2px}" +
      ".pge-vrow-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}" +
      ".pge-vrow{display:flex;align-items:center;gap:7px;padding:4px 6px;border:1px solid #232a3a;border-radius:6px;background:#101319;min-width:0}" +
      ".pge-vicon{width:26px;height:26px;flex:none;image-rendering:pixelated;object-fit:contain}" +
      ".pge-vname{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#cfd6ea}" +
      ".pge-vrow .pge-in{flex:0 0 72px;width:72px}" +
      ".pge-micro{width:34px;height:34px;flex:none;object-fit:contain}" +
      "#pge-tip{position:fixed;z-index:1000000;max-width:270px;background:#0b0e14;border:1px solid #3a4258;color:#cfd6ea;padding:7px 9px;border-radius:7px;font:11px/1.45 ui-monospace,Consolas,monospace;pointer-events:none;opacity:0;transition:opacity .12s;box-shadow:0 10px 30px rgba(0,0,0,.55)}" +
      "#pge-tip.show{opacity:1}";

    var style = document.createElement("style");
    style.id = "pge-css";
    style.textContent = css;
    document.head.appendChild(style);
  }

  function buildPanel() {
    injectCss();

    var panel = h("div", { id: "pge-panel" });

    // header
    var dirty = h("span", { class: "pge-dirty", text: "saved" });
    var title = h("div", { class: "pge-title" },
      h("span", { class: "pge-logo", text: "◈" }),
      h("span", { text: "PokéRogue Online Editor" }),
      h("span", { class: "pge-v", text: "v" + CFG.uiVersion }),
      dirty,
      h("span", { class: "pge-spacer" }),
      h("button", { class: "pge-hbtn", type: "button", title: "Collapse", text: "—", onclick: function () { panel.classList.toggle("pge-collapsed"); } }),
      h("button", { class: "pge-hbtn", type: "button", title: "Hide (Insert / ~)", text: "×", onclick: function () { panel.classList.add("pge-hidden"); } })
    );

    var actions = h("div", { class: "pge-actions" },
      withTip(button("Re-scan memory", function () {
        hookScene();
        setStatus(ctx.scene ? "Live scene hooked." : "No live scene found — API mode.", ctx.scene ? "ok" : "warn");
        render();
      }), "Try to locate the live Phaser game/scene and hook it. If it can't (normal on Phaser 4), the editor keeps using the server API."),
      withTip(button("Save & Sync", saveAndSync, "primary"),
        "Serialize the edited system/session data and send it through the game's own /savedata endpoint. Then reload the page so the client reads it. Don't spam this — the server rate-limits."),
      withTip(button("Verify on server", function () { verifyServer(false); }),
        "Ask /savedata/system/verify whether the server accepts the current system data. If it says invalid, it returns its own copy."),
      withTip(button("Revert to snapshot", revert, "warn"),
        "Restore the exact system + session data captured when the editor first loaded. Nothing is sent until you press Save & Sync.")
    );

    var status = h("div", { class: "pge-status", text: state.status.msg });
    status.className = "pge-status " + state.status.kind;

    var header = h("div", { class: "pge-header" }, title, actions, status);

    var tabs = h("div", { class: "pge-tabs" });
    TABS.forEach(function (t) {
      var b = h("button", { class: "pge-tab" + (state.tab === t[0] ? " active" : ""), type: "button", text: t[1] });
      b.addEventListener("click", function () { state.tab = t[0]; render(); });
      tabs.appendChild(b);
    });

    var body = h("div", { class: "pge-body" });

    panel.appendChild(header);
    panel.appendChild(tabs);
    panel.appendChild(body);
    document.body.appendChild(panel);

    ui.panel = panel;
    ui.header = header;
    ui.tabs = tabs;
    ui.body = body;
    ui.status = status;
    ui.dirty = dirty;

    makeDraggable(panel, header);
  }

  function makeDraggable(panel, handle) {
    var sx = 0, sy = 0, ox = 0, oy = 0, drag = false;
    handle.addEventListener("mousedown", function (e) {
      if (e.target.closest("button")) return;
      drag = true;
      sx = e.clientX; sy = e.clientY;
      var r = panel.getBoundingClientRect();
      ox = r.left; oy = r.top;
      e.preventDefault();
    });
    window.addEventListener("mousemove", function (e) {
      if (!drag) return;
      panel.style.left = clamp(ox + (e.clientX - sx), 0, window.innerWidth - 80) + "px";
      panel.style.top = clamp(oy + (e.clientY - sy), 0, window.innerHeight - 40) + "px";
    });
    window.addEventListener("mouseup", function () { drag = false; });
  }

  function render() {
    if (!ui.panel) return;
    // tabs
    Array.prototype.forEach.call(ui.tabs.children, function (b, i) {
      b.classList.toggle("active", TABS[i][0] === state.tab);
    });
    // status
    ui.status.textContent = state.status.msg;
    ui.status.className = "pge-status " + state.status.kind;
    updateDirtyBadge();
    // body
    ui.body.innerHTML = "";
    var node;
    try {
      if (state.tab === "presets") node = renderPresets();
      else if (state.tab === "dex") node = renderDexTab();
      else if (state.tab === "items") node = renderItemsTab();
      else if (state.tab === "achv") node = renderAchievementsTab();
      else node = renderRunTab();
    } catch (e) {
      console.error("[PGE] render error", e);
      node = h("div", { class: "pge-note", text: "Render error: " + e.message });
    }
    ui.body.appendChild(node);
  }

  // ---------------------------------------------------------------------------
  // Tab: Presets
  // ---------------------------------------------------------------------------
  function renderPresets() {
    if (!state.system) return h("div", { class: "pge-empty", text: "No system data loaded. Log in and press Re-scan." });

    var wrap = h("div");
    wrap.appendChild(h("div", { class: "pge-note", text: "Presets edit the loaded copy. Press 'Save & Sync', then reload the page so the client reads the new data. The server validates system data — if it disagrees, 'Verify on server' will tell you." }));

    var candy = h("input", { type: "number", class: "pge-in", value: 999, min: 0, max: CFG.maxCandy });
    wrap.appendChild(card("Unlock all starters (maxed)",
      h("div", { class: "pge-note", text: "Every species: caught/seen, all IVs 31, all natures, all abilities + passive, 4 egg moves, max cost reduction, shiny tiers 1–3." }),
      h("div", { class: "pge-rowbtns" },
        h("label", { class: "pge-field" }, h("span", { class: "pge-lbl", text: "Candy each" }), candy),
        button("Unlock everything", function () { unlockAllStarters(candy.value); }, "primary")
      )
    ));

    wrap.appendChild(card("Modes & achievements",
      h("div", { class: "pge-note", text: "Unlocks Endless, Spliced Endless, the Mini Black Hole and Eviolite unlocks, plus every achievement key." }),
      button("Unlock all modes + achievements", unlockModesAndAchv)
    ));

    wrap.appendChild(card("Eggs",
      h("div", { class: "pge-note", text: "Sets every current egg to 1 wave remaining so it hatches on the next wave clear." }),
      button("Hatch all eggs", hatchAllEggs)
    ));

    // Clean slate (two-step confirm so it is hard to hit by accident)
    var armed = false;
    var resetBtn = button("Reset to clean slate", function () {
      if (!armed) {
        armed = true;
        resetBtn.textContent = "Click again to confirm reset";
        resetBtn.classList.add("warn");
        setStatus("Clean slate armed — click again within 5 seconds.", "warn");
        setTimeout(function () {
          if (!armed) return;
          armed = false;
          if (resetBtn.isConnected) {
            resetBtn.textContent = "Reset to clean slate";
            resetBtn.classList.remove("warn");
          }
        }, 5000);
        return;
      }
      armed = false;
      cleanSlate();
    }, "warn");
    withTip(resetBtn, "Wipe the loaded copy back to a new-account state: default starters only, no achievements, unlocks, vouchers, eggs or stats. Keeps your trainer id. Edits memory only — Save & Sync to commit, Revert to undo.");

    wrap.appendChild(card("Clean slate",
      h("div", { class: "pge-note", text: "Fresh-account state: default starters only. Nothing is sent until you press Save & Sync, and Revert to snapshot can undo it." }),
      resetBtn
    ));

    wrap.appendChild(card("Server check",
      h("div", { class: "pge-note", text: "After syncing, ask the server whether it accepts the system data. If invalid, you can pull the authoritative copy back into the editor." }),
      h("div", { class: "pge-rowbtns" },
        button("Verify on server", function () { verifyServer(false); }),
        button("Load server version", loadServerVersion, "warn")
      )
    ));
    return wrap;
  }

  // ---------------------------------------------------------------------------
  // Tab: Dex / Starters
  // ---------------------------------------------------------------------------
  function renderDexTab() {
    if (!state.system) return h("div", { class: "pge-empty", text: "No system data loaded." });

    var left = h("div", { class: "pge-dex-list" });
    var right = h("div", { class: "pge-dex-edit" });
    var search = h("input", { type: "search", class: "pge-in", placeholder: "Search name or Dex ID…" });
    search.value = state.speciesFilter;

    function fillList() {
      left.innerHTML = "";
      var ids = Object.keys(state.system.dexData || {}).map(Number).sort(function (a, b) { return a - b; });
      var f = state.speciesFilter.trim().toLowerCase();
      var shown = 0, total = 0;
      ids.forEach(function (id) {
        var nm = nameOf("species", id);
        if (f && String(id) !== f && nm.toLowerCase().indexOf(f) < 0) return;
        total++;
        if (shown >= 400) return;
        shown++;
        var b = h("button", { class: "pge-sp" + (id === state.speciesId ? " active" : ""), type: "button" },
          h("span", { class: "pge-sp-id", text: "#" + id }),
          h("span", { class: "pge-sp-nm", text: nm })
        );
        b.addEventListener("click", function () { state.speciesId = id; render(); });
        left.appendChild(b);
      });
      if (total > shown) left.appendChild(h("div", { class: "pge-note", text: "Showing first " + shown + " of " + total + " — refine the search." }));
      if (total === 0) left.appendChild(h("div", { class: "pge-empty", text: "No match." }));
    }

    search.addEventListener("input", function () { state.speciesFilter = search.value; fillList(); });

    fillList();
    right.appendChild(renderSpeciesEditor());

    return h("div", null,
      h("div", { class: "pge-dex-bar" }, search),
      h("div", { class: "pge-dex-cols" }, left, right)
    );
  }

  function ensureDex(id) {
    var dex = state.system.dexData = state.system.dexData || {};
    if (!dex[id]) {
      dex[id] = {
        seenAttr: 0, caughtAttr: 0, natureAttr: 0, seenCount: 0, caughtCount: 0,
        hatchedCount: 0, ivs: [0, 0, 0, 0, 0, 0], ribbons: findRibbonsShape()
      };
    }
    var e = dex[id];
    if (!Array.isArray(e.ivs)) e.ivs = [0, 0, 0, 0, 0, 0];
    while (e.ivs.length < 6) e.ivs.push(0);
    return e;
  }

  function shinyTier(e) {
    var v = toBig(e.caughtAttr);
    if ((v & 2n) === 0n) return 0;
    if ((v & 64n) !== 0n) return 3;
    if ((v & 32n) !== 0n) return 2;
    return 1;
  }
  function setShinyTier(e, tier) {
    var v = toBig(e.caughtAttr);
    v = v & ~(2n | 32n | 64n);
    if (tier === 0) {
      v = v | 1n;
    } else {
      v = v | 2n;
      if (tier === 1) v = v | 16n;
      if (tier === 2) v = v | 32n;
      if (tier === 3) v = v | 64n;
    }
    e.caughtAttr = jsonBig(v);
    mark("system");
  }

  function renderSpeciesEditor() {
    var id = state.speciesId;
    var e = ensureDex(id);
    var st = (state.system.starterData || {})[id];
    var wrap = h("div");

    // sprite preview — updates every time you pick a species in the list
    var caught = toBig(e.caughtAttr) !== 0n;
    var seen = toBig(e.seenAttr) !== 0n;
    var tier = shinyTier(e);
    wrap.appendChild(h("div", { class: "pge-sp-head" },
      spriteBox(id, "pge-sprite", 96, tier),
      h("div", { class: "pge-sp-meta" },
        h("div", { class: "pge-sp-name", text: nameOf("species", id) }),
        h("div", { class: "pge-sp-sub", text: "Dex #" + id + (tier ? " · shiny tier " + tier : " · normal") }),
        h("div", { class: "pge-sp-sub", text: caught ? "Caught" : seen ? "Seen only" : "Not seen" })
      )
    ));

    // ownership
    var own = h("div", null,
      checkField("Caught", caught, function (on) {
        e.caughtAttr = on ? BASE_ATTR : 0;
        e.caughtCount = on ? Math.max(1, e.caughtCount || 0) : 0;
        mark("system"); render();
      }),
      checkField("Seen", seen, function (on) {
        e.seenAttr = on ? BASE_ATTR : 0;
        e.seenCount = on ? Math.max(1, e.seenCount || 0) : 0;
        mark("system"); render();
      }),
      checkField("Male", bitOn(e, "caughtAttr", 4), function (on) { setBit(e, "caughtAttr", 4, on); setBit(e, "seenAttr", 4, on); render(); }),
      checkField("Female", bitOn(e, "caughtAttr", 8), function (on) { setBit(e, "caughtAttr", 8, on); setBit(e, "seenAttr", 8, on); render(); })
    );

    var tierSel = selectField("Shiny tier", [[0, "None"], [1, "Tier 1"], [2, "Tier 2"], [3, "Tier 3"]], shinyTier(e), function (v) {
      setShinyTier(e, parseInt(v, 10));
      render();
    });
    var allShiny = button("Own all tiers", function () { e.caughtAttr = ALL_SHINY; mark("system"); render(); });

    wrap.appendChild(card("Ownership", h("div", null, own, h("div", { class: "pge-grid" }, tierSel, h("div", { class: "pge-rowbtns" }, allShiny)))));

    // IVs
    var ivGrid = grid(e.ivs.map(function (v, i) {
      return numField(["HP", "Atk", "Def", "SpA", "SpD", "Spe"][i], v, function (n) { e.ivs[i] = clamp(n, 0, 31); mark("system"); }, 0, 31);
    }));
    wrap.appendChild(card("IVs", ivGrid));

    // Natures
    var natureChips = h("div", { class: "pge-chips" });
    NATURES.forEach(function (nm, i) {
      var bit = 1 << (i + 1);
      var on = bitOn(e, "natureAttr", bit);
      var c = h("button", { class: "pge-chip" + (on ? " on" : ""), type: "button", text: nm });
      c.addEventListener("click", function () {
        e.natureAttr = bitOn(e, "natureAttr", bit) ? (e.natureAttr & ~bit) : (e.natureAttr | bit);
        mark("system"); render();
      });
      natureChips.appendChild(c);
    });
    wrap.appendChild(card("Natures",
      h("div", { class: "pge-rowbtns" },
        button("All", function () { e.natureAttr = CFG.allNatures; mark("system"); render(); }),
        button("None", function () { e.natureAttr = 0; mark("system"); render(); })
      ),
      natureChips
    ));

    // Starter data
    if (st) {
      var abilityBoxes = h("div", null);
      Object.keys(ABILITY_BITS).forEach(function (nm) {
        var bit = ABILITY_BITS[nm];
        abilityBoxes.appendChild(checkField(nm, bitOn(st, "abilityAttr", bit), function (on) { setBit(st, "abilityAttr", bit, on); }));
      });

      var eggBoxes = h("div", null);
      [0, 1, 2, 3].forEach(function (i) {
        var bit = 1 << i;
        eggBoxes.appendChild(checkField("Egg move " + (i + 1), bitOn(st, "eggMoves", bit), function (on) { setBit(st, "eggMoves", bit, on); }));
      });

      var starterCard = card("Starter",
        grid([
          numField("Candy", st.candyCount || 0, function (n) { st.candyCount = clamp(n, 0, CFG.maxCandy); mark("system"); }, 0, CFG.maxCandy),
          selectField("Cost reduction", [[0, "0"], [1, "1"], [2, "2 (max)"]], st.valueReduction || 0, function (v) { st.valueReduction = parseInt(v, 10); mark("system"); }),
          numField("Friendship", st.friendship || 0, function (n) { st.friendship = clamp(n, 0, 255); mark("system"); }, 0, 255),
          numField("Classic wins", st.classicWinCount || 0, function (n) { st.classicWinCount = n; mark("system"); }, 0)
        ]),
        checkField("Passive unlocked", (st.passiveAttr || 0) > 0, function (on) { st.passiveAttr = on ? 1 : 0; mark("system"); }),
        h("div", { class: "pge-sec", text: "Abilities" }), abilityBoxes,
        h("div", { class: "pge-sec", text: "Egg moves" }), eggBoxes
      );
      wrap.appendChild(starterCard);

      if (st.moveset) {
        var ms = Array.isArray(st.moveset) ? st.moveset : [];
        wrap.appendChild(card("Saved starter moveset (read-only)", h("div", { class: "pge-note", text: ms.map(function (m) { return nameOf("moves", m); }).join(", ") || "(none)" })));
      }
    } else {
      wrap.appendChild(h("div", { class: "pge-note", text: "This species has no starter entry (not selectable as a starter)." }));
    }

    return wrap;
  }

  // ---------------------------------------------------------------------------
  // Tab: Vouchers / Eggs / Stats
  // ---------------------------------------------------------------------------
  function renderItemsTab() {
    if (!state.system) return h("div", { class: "pge-empty", text: "No system data loaded." });
    var sys = state.system;
    var wrap = h("div");

    // vouchers — each tier gets its real in-game icon next to the count
    var vc = sys.voucherCounts = sys.voucherCounts || {};
    var vRows = h("div", { class: "pge-vrow-list" }, VOUCHERS.map(function (nm, i) {
      var key = String(i);
      if (typeof vc[key] !== "number") vc[key] = parseInt(vc[key], 10) || 0;
      var inp = h("input", { type: "number", class: "pge-in", value: vc[key], min: 0 });
      inp.addEventListener("change", function () {
        var n = clamp(parseInt(inp.value, 10) || 0, 0, 9999);
        inp.value = n;
        vc[key] = n;
        mark("system");
      });
      var icon = h("img", {
        class: "pge-vicon", src: itemIconUrl(VOUCHER_ICONS[i]),
        alt: nm + " voucher", title: nm + " voucher"
      });
      icon.addEventListener("error", function () { icon.classList.add("pge-sprite-off"); });
      return h("div", { class: "pge-vrow" },
        icon,
        h("span", { class: "pge-vname", text: nm }),
        inp
      );
    }));
    wrap.appendChild(card("Egg gacha vouchers", vRows));

    // eggs
    var eggs = sys.eggs = sys.eggs || [];
    var eggWrap = h("div");
    if (!eggs.length) eggWrap.appendChild(h("div", { class: "pge-note", text: "No eggs." }));
    eggs.forEach(function (eg, idx) {
      var box = h("div", { class: "pge-party" });
      box.appendChild(h("div", { class: "pge-party-h" },
        spriteBox(eg.species || 0, "pge-micro", 34,
          eg.isShiny ? (parseInt(eg.variantTier, 10) || 0) + 1 : 0),
        h("span", { text: "Egg #" + (idx + 1) }),
        h("span", { class: "pge-v", text: nameOf("species", eg.species) }),
        h("span", { class: "pge-spacer", style: { flex: "1" } }),
        button("Remove", function () { eggs.splice(idx, 1); mark("system"); render(); }, "warn")
      ));
      box.appendChild(grid([
        numField("Species id", eg.species || 0, function (n) { eg.species = n; mark("system"); render(); }, 0),
        selectField("Tier", [[0, "Common"], [1, "Rare"], [2, "Epic"], [3, "Legendary"]], eg.tier || 0, function (v) { eg.tier = parseInt(v, 10); mark("system"); }),
        numField("Hatch waves left", eg.hatchWaves || 0, function (n) { eg.hatchWaves = n; mark("system"); }, 0),
        selectField("Shiny", [[0, "No"], [1, "Yes"]], eg.isShiny ? 1 : 0, function (v) { eg.isShiny = !!parseInt(v, 10); mark("system"); }),
        selectField("Variant tier", [[0, "Standard"], [1, "Rare"], [2, "Epic"]], eg.variantTier || 0, function (v) { eg.variantTier = parseInt(v, 10); mark("system"); }),
        numField("Egg move index", eg.eggMoveIndex || 0, function (n) { eg.eggMoveIndex = clamp(n, 0, 3); mark("system"); }, 0, 3)
      ]));
      eggWrap.appendChild(box);
    });
    wrap.appendChild(card("Eggs",
      h("div", { class: "pge-rowbtns" }, button("Add egg", function () {
        var maxId = 0;
        eggs.forEach(function (x) { maxId = Math.max(maxId, parseInt(x.id, 10) || 0); });
        eggs.push({
          id: maxId + 1, tier: 0, sourceType: 0, hatchWaves: 10, timestamp: Date.now(),
          variantTier: 0, isShiny: false, species: 1, eggMoveIndex: 0, overrideHiddenAbility: false
        });
        mark("system"); render();
      }), button("Hatch all", hatchAllEggs)),
      eggWrap
    ));

    // stats
    var stats = sys.gameStats = sys.gameStats || {};
    var sGrid = grid(STAT_FIELDS.map(function (key) {
      if (typeof stats[key] !== "number") stats[key] = parseInt(stats[key], 10) || 0;
      return numField(STAT_LABELS[key] || key, stats[key], function (n) { stats[key] = n; mark("system"); }, 0);
    }));
    wrap.appendChild(card("Trainer stats", sGrid));

    return wrap;
  }

  // ---------------------------------------------------------------------------
  // Tab: Achievements
  // ---------------------------------------------------------------------------
  function renderAchievementsTab() {
    if (!state.system) return h("div", { class: "pge-empty", text: "No system data loaded." });
    var sys = state.system;
    sys.achvUnlocks = sys.achvUnlocks || {};
    var achv = PG_DATA.achv || [];

    var counter = h("span", { class: "pge-v" });
    function refreshCounter() {
      var n = 0;
      achv.forEach(function (a) { if (sys.achvUnlocks[a.k]) n++; });
      counter.textContent = n + " / " + achv.length + " unlocked";
    }

    var list = h("div", { class: "pge-achv-list" });
    var search = h("input", { type: "search", class: "pge-in", placeholder: "Filter by name or key…", style: { width: "100%" } });

    function fill() {
      list.innerHTML = "";
      var f = search.value.trim().toLowerCase();
      var shown = 0;
      achv.forEach(function (a) {
        if (f && a.k.toLowerCase().indexOf(f) < 0 && String(a.n || "").toLowerCase().indexOf(f) < 0) return;
        shown++;
        var cb = h("input", { type: "checkbox", checked: !!sys.achvUnlocks[a.k] });
        cb.addEventListener("change", function () {
          if (cb.checked) sys.achvUnlocks[a.k] = Date.now();
          else delete sys.achvUnlocks[a.k];
          mark("system");
          refreshCounter();
        });
        var icon = h("img", {
          class: "pge-achv-icon", src: a.i ? itemIconUrl(a.i) : "", alt: "",
          title: a.i || "", loading: "lazy"
        });
        if (!a.i) icon.classList.add("pge-sprite-off");
        icon.addEventListener("error", function () { icon.classList.add("pge-sprite-off"); });
        list.appendChild(h("div", { class: "pge-achv" },
          icon,
          h("label", { class: "pge-check" }, cb),
          h("div", { class: "pge-achv-txt" },
            h("div", { class: "pge-achv-name", text: a.n || a.k }),
            a.d ? h("div", { class: "pge-achv-desc", text: a.d }) : null
          ),
          h("span", { class: "pge-achv-key", text: a.k })
        ));
      });
      if (!shown) list.appendChild(h("div", { class: "pge-empty", text: "No match." }));
    }
    search.addEventListener("input", fill);

    function setAll(on) {
      if (on) {
        var t = Date.now();
        achv.forEach(function (a) { sys.achvUnlocks[a.k] = t; });
      } else {
        sys.achvUnlocks = {};
      }
      mark("system");
      fill();
      refreshCounter();
    }

    fill();
    refreshCounter();

    return h("div", null,
      card("Achievements",
        h("div", { class: "pge-note", text: "Tick or untick individual achievements. The right-hand key is what the game stores in achvUnlocks; names/descriptions come from the upstream locale." }),
        h("div", { class: "pge-rowbtns" },
          button("Unlock all", function () { setAll(true); }, "primary"),
          button("Lock all", function () { setAll(false); }, "warn"),
          counter
        ),
        search
      ),
      list
    );
  }

  // ---------------------------------------------------------------------------
  // Tab: Live Run
  // ---------------------------------------------------------------------------
  function renderRunTab() {
    if (!state.session) {
      return h("div", null,
        h("div", { class: "pge-empty", text: "No active run loaded (lastSessionSlot=" + state.slot + ")." }),
        h("div", { class: "pge-rowbtns", style: { justifyContent: "center" } },
          button("Load session for slot " + state.slot, async function () {
            try {
              var s = await getSessionData(state.slot);
              if (s) { state.session = s; state.dirty.session = false; setStatus("Session loaded.", "ok"); }
              else setStatus("No session found in slot " + state.slot + ".", "warn");
            } catch (e) { setStatus("Session load failed: " + e.message, "err"); }
            render();
          }, "primary")
        )
      );
    }
    var sess = state.session;
    var wrap = h("div");
    wrap.appendChild(h("div", { class: "pge-note", text: "Edits here change the run's savedata. Save & Sync writes it; reload the page (or start the run again) to apply. The server may clamp impossible values." }));

    sess.arena = sess.arena || {};
    wrap.appendChild(card("Run",
      grid([
        numField("Money", sess.money || 0, function (n) { sess.money = n; mark("session"); }, 0),
        numField("Wave index", sess.waveIndex || 0, function (n) { sess.waveIndex = n; mark("session"); }, 1),
        selectField("Biome", BIOMES, sess.arena.biome || 0, function (v) { sess.arena.biome = parseInt(v, 10); mark("session"); }),
        selectField("Game mode", GAME_MODES, sess.gameMode || 0, function (v) { sess.gameMode = parseInt(v, 10); mark("session"); }),
        numField("Score", sess.score || 0, function (n) { sess.score = n; mark("session"); }, 0),
        numField("Play time (s)", sess.playTime || 0, function (n) { sess.playTime = n; mark("session"); }, 0)
      ])
    ));

    // party
    var party = sess.party = sess.party || [];
    var luckTotal = party.reduce(function (a, p) { return a + (parseInt(p.luck, 10) || 0); }, 0);
    var partyWrap = h("div");
    party.forEach(function (p, idx) { partyWrap.appendChild(renderPartyMember(p, idx, party)); });
    wrap.appendChild(card("Active party — team luck " + luckTotal, partyWrap));

    // modifiers
    var mods = sess.modifiers = sess.modifiers || [];
    var modWrap = h("div", { class: "pge-mods" });
    mods.forEach(function (m, i) {
      var row = h("div", { class: "pge-mod" });
      var idIn = h("input", { type: "text", class: "pge-in", value: m.typeId || "" });
      idIn.addEventListener("change", function () { m.typeId = idIn.value.trim(); mark("session"); });
      var stack = h("input", { type: "number", class: "pge-in n", value: m.stackCount || 1, min: 1 });
      stack.addEventListener("change", function () { m.stackCount = clamp(parseInt(stack.value, 10) || 1, 1, 9999); mark("session"); });
      row.appendChild(idIn);
      row.appendChild(stack);
      row.appendChild(button("×", function () { mods.splice(i, 1); mark("session"); render(); }, "warn"));
      modWrap.appendChild(row);
    });
    if (!mods.length) modWrap.appendChild(h("div", { class: "pge-note", text: "No modifiers." }));

    var addId = h("input", { type: "text", class: "pge-in", placeholder: "TYPE_ID e.g. SHINY_CHARM", list: "pge-modlist" });
    var addStack = h("input", { type: "number", class: "pge-in n", value: 1, min: 1 });
    var dl = h("datalist", { id: "pge-modlist" });
    MOD_SUGGEST.forEach(function (t) { dl.appendChild(h("option", { value: t })); });

    wrap.appendChild(card("Modifiers / items",
      h("div", { class: "pge-note", text: "typeId must match a real modifier id. className is left blank; if the run will not rebuild an item, remove it and add it again rather than guessing the internal class." }),
      modWrap,
      h("div", { class: "pge-rowbtns" },
        addId, addStack,
        button("Add", function () {
          var id = addId.value.trim();
          if (!id) return;
          mods.push({
            player: true, typeId: id, typePregenArgs: null, args: [],
            stackCount: clamp(parseInt(addStack.value, 10) || 1, 1, 9999), className: ""
          });
          addId.value = "";
          mark("session"); render();
        }, "primary")
      ),
      dl
    ));

    return wrap;
  }

  function renderPartyMember(p, idx, party) {
    var box = h("div", { class: "pge-party" });
    box.appendChild(h("div", { class: "pge-party-h" },
      h("span", { text: "#" + (idx + 1) }),
      h("span", { text: nameOf("species", p.species) }),
      h("span", { class: "pge-v", text: "Lv " + (p.level || 0) })
    ));

    box.appendChild(grid([
      numField("Species id", p.species || 0, function (n) { p.species = n; mark("session"); render(); }, 0),
      textField("Nickname", p.nickname, function (v) { p.nickname = v; mark("session"); }),
      numField("Level", p.level || 0, function (n) { p.level = clamp(n, 1, 10000); mark("session"); render(); }, 1),
      numField("Exp", p.exp || 0, function (n) { p.exp = n; mark("session"); }, 0),
      numField("Friendship", p.friendship || 0, function (n) { p.friendship = clamp(n, 0, 255); mark("session"); }, 0, 255),
      numField("Luck", p.luck || 0, function (n) { p.luck = clamp(n, 0, 99); mark("session"); }, 0),
      selectField("Nature", NATURES.map(function (n, i) { return [i, n]; }), p.nature || 0, function (v) { p.nature = parseInt(v, 10); mark("session"); }),
      numField("Ability index", p.abilityIndex || 0, function (n) { p.abilityIndex = clamp(n, 0, 2); mark("session"); }, 0, 2),
      selectField("Shiny", [[0, "No"], [1, "Yes"]], p.shiny ? 1 : 0, function (v) { p.shiny = !!parseInt(v, 10); mark("session"); }),
      selectField("Variant", [[0, "0"], [1, "1"], [2, "2"]], p.variant || 0, function (v) { p.variant = parseInt(v, 10); mark("session"); }),
      selectField("Status", STATUSES.map(function (n, i) { return [i, n]; }), p.status && typeof p.status === "object" ? p.status.effect || 0 : 0, function (v) {
        var eff = parseInt(v, 10);
        if (eff === 0) p.status = null;
        else { p.status = p.status && typeof p.status === "object" ? p.status : {}; p.status.effect = eff; }
        mark("session");
      })
    ]));

    box.appendChild(h("div", { class: "pge-note", text: "HP and the six stats are recalculated from level, IVs and nature when the run loads, so they are not editable here. Change the level or IVs instead." }));

    // IVs
    if (!Array.isArray(p.ivs)) p.ivs = [0, 0, 0, 0, 0, 0];
    while (p.ivs.length < 6) p.ivs.push(0);
    box.appendChild(h("div", { class: "pge-sec", text: "IVs" }));
    box.appendChild(grid(p.ivs.map(function (v, i) {
      return numField(["HP", "Atk", "Def", "SpA", "SpD", "Spe"][i], v, function (n) { p.ivs[i] = clamp(n, 0, 31); mark("session"); }, 0, 31);
    })));

    // Moves
    box.appendChild(h("div", { class: "pge-sec", text: "Moves" }));
    var moveset = p.moveset = p.moveset || [];
    while (moveset.length < 4) moveset.push({ moveId: 0, ppUsed: 0, ppUp: 0 });
    moveset.forEach(function (m) {
      var row = h("div", { class: "pge-move" });
      var idIn = h("input", { type: "number", class: "pge-in", value: m.moveId || 0, min: 0 });
      idIn.addEventListener("change", function () { m.moveId = parseInt(idIn.value, 10) || 0; mark("session"); render(); });
      var ppUsed = h("input", { type: "number", class: "pge-in", value: m.ppUsed || 0, min: 0 });
      ppUsed.addEventListener("change", function () { m.ppUsed = parseInt(ppUsed.value, 10) || 0; mark("session"); });
      var ppUp = h("input", { type: "number", class: "pge-in", value: m.ppUp || 0, min: 0, max: 3 });
      ppUp.addEventListener("change", function () { m.ppUp = clamp(parseInt(ppUp.value, 10) || 0, 0, 3); mark("session"); });
      row.appendChild(idIn);
      row.appendChild(ppUsed);
      row.appendChild(ppUp);
      row.appendChild(h("span", { class: "pge-name", text: nameOf("moves", m.moveId) }));
      box.appendChild(row);
    });
    box.appendChild(h("div", { class: "pge-note", text: "inputs = moveId / ppUsed / ppUp" }));

    return box;
  }

  // ---------------------------------------------------------------------------
  // Hotkey + boot
  // ---------------------------------------------------------------------------
  function togglePanel() {
    if (!ui.panel) return;
    ui.panel.classList.toggle("pge-hidden");
  }

  function start() {
    installFetchSniffer();
    buildPanel();
    render();

    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Insert" || e.key === "`" || e.key === "~") {
        e.preventDefault();
        togglePanel();
      }
    });

    window.PGE = {
      state: state,
      ctx: ctx,
      api: api,
      render: render,
      reload: boot,
      save: saveAndSync,
      verify: function () { return verifyServer(false); },
      unlockStarters: unlockAllStarters,
      unlockModes: unlockModesAndAchv,
      hatchEggs: hatchAllEggs,
      cleanSlate: cleanSlate,
      loadServerVersion: loadServerVersion
    };

    boot();
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
