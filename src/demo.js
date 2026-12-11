const node = (groupId, artifactId, version, scope = 'compile', children = []) =>
  ({ groupId, artifactId, version, scope, type: 'jar', classifier: '', optional: 'false', children });

export const demo = node('br.exemplo', 'demo-api', '1.0.0', '', [
  node('org.springframework', 'spring-web', '6.1.14', 'compile', [
    node('org.springframework', 'spring-beans', '6.1.14'),
    node('org.springframework', 'spring-core', '6.1.14', 'compile', [
      node('org.springframework', 'spring-jcl', '6.1.14'),
    ]),
  ]),
  node('com.fasterxml.jackson.core', 'jackson-databind', '2.17.3', 'compile', [
    node('com.fasterxml.jackson.core', 'jackson-annotations', '2.17.3'),
    node('com.fasterxml.jackson.core', 'jackson-core', '2.17.3'),
  ]),
  node('org.junit.jupiter', 'junit-jupiter', '5.11.3', 'test', [
    node('org.junit.jupiter', 'junit-jupiter-api', '5.11.3', 'test'),
  ]),
]);
