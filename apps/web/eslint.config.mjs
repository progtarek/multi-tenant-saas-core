import base from '@sword/config/eslint';
import next from '@sword/config/eslint-next';

export default [...base, ...next, { ignores: ['.next/**'] }];
