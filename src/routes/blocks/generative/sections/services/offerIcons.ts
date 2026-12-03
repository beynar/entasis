import type { Snippet } from 'svelte';
import { appWindowIcon } from 'entasis/icons/appWindow';
import { bankIcon } from 'entasis/icons/bank';
import { buildingsIcon } from 'entasis/icons/buildings';
import { chalkboardTeacherIcon } from 'entasis/icons/chalkboardTeacher';
import { codeIcon } from 'entasis/icons/code';
import { compassIcon } from 'entasis/icons/compass';
import { factoryIcon } from 'entasis/icons/factory';
import { heartbeatIcon } from 'entasis/icons/heartbeat';
import { lifebuoyIcon } from 'entasis/icons/lifebuoy';
import { paintBrushIcon } from 'entasis/icons/paintBrush';
import { plugsIcon } from 'entasis/icons/plugs';
import { rocketLaunchIcon } from 'entasis/icons/rocketLaunch';

/** The Entasis icon behind each offer's `icon` key in `copy.ts`. */
export const offerIcons: Record<string, Snippet> = {
	compass: compassIcon,
	plugs: plugsIcon,
	rocket: rocketLaunchIcon,
	chalkboard: chalkboardTeacherIcon,
	code: codeIcon,
	lifebuoy: lifebuoyIcon,
	app: appWindowIcon,
	paint: paintBrushIcon,
	heartbeat: heartbeatIcon,
	bank: bankIcon,
	factory: factoryIcon,
	buildings: buildingsIcon
};
