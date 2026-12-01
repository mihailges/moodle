<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

namespace core\router\schema\objects;

use core\exception\coding_exception;
use core\exception\field_errors_exception;
use core\router\schema\specification;

/**
 * A schema to describe an array of things. These could be any type, including other schema definitions.
 *
 * See https://spec.openapis.org/oas/v3.1.0#model-with-map-dictionary-properties for relevant documentation.
 *
 * @package    core
 * @copyright  2023 Andrew Lyons <andrew@nicols.co.uk>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class schema_object extends type_base {
    /**
     * An array of things.
     *
     * @param type_base[] $content The child content
     * @param mixed[] ...$extra
     * @throws coding_exception
     */
    public function __construct(
        /** @var type_base[] The child content */
        protected array $content,

        ...$extra,
    ) {
        foreach ($content as $child) {
            if (!$child instanceof type_base) {
                throw new coding_exception('Content must be an array of type_base objects');
            }
        }

        parent::__construct(...$extra);
    }

    /**
     * Whether this schema object has this key as a type.
     *
     * @param string $key
     * @return bool
     */
    public function has(string $key): bool {
        return isset($this->content[$key]);
    }

    /**
     * Get the schema object for this key.
     *
     * @param string $key
     * @return type_base
     */
    public function get(string $key): type_base {
        return $this->content[$key];
    }

    #[\Override]
    public function validate_data(mixed $data) {
        return $this->validate_as_root($data);
    }

    #[\Override]
    public function validate_value(mixed $data, array $path, array &$errors): mixed {
        // A JSON object decodes to an associative array, or to an empty array for {}.
        if (!is_array($data) || ($data !== [] && array_is_list($data))) {
            $errors[] = $this->get_invalid_value_error($path);
            return null;
        }

        foreach ($this->content as $key => $child) {
            if ($child->is_required() && !array_key_exists($key, $data)) {
                $fieldpath = [...$path, (string) $key];
                $errors[] = field_errors_exception::error(
                    'missingfield',
                    get_string('missingfield', 'error', implode('.', $fieldpath)),
                    ...$fieldpath,
                );
            }
        }

        $validated = [];
        foreach ($data as $key => $value) {
            $fieldpath = [...$path, (string) $key];
            if (!$this->has($key)) {
                $errors[] = field_errors_exception::error(
                    'unknownfield',
                    get_string('unknownfield', 'error', implode('.', $fieldpath)),
                    ...$fieldpath,
                );
                continue;
            }

            $validated[$key] = $this->validate_field($key, $this->content[$key], $value, $fieldpath, $errors);
        }

        return $validated;
    }

    /**
     * Validate the value of one of the fields of this object.
     *
     * @param string $key The name of the field
     * @param type_base $type The schema of the field
     * @param mixed $value
     * @param string[] $path The names leading to the value in the request, including the name of the field
     * @param array $errors The problem entries found so far
     * @return mixed The validated value
     */
    protected function validate_field(string $key, type_base $type, mixed $value, array $path, array &$errors): mixed {
        return $type->validate_value($value, $path, $errors);
    }

    #[\Override]
    public function get_openapi_description(
        specification $api,
        ?string $path = null,
    ): ?\stdClass {
        $data = (object) [
            'description' => $this->description,
            'type' => 'object',
            'properties' => (object) [],
        ];

        if (empty($this->description)) {
            unset($data->description);
        }

        $required = [];
        foreach ($this->content as $name => $content) {
            $data->properties->{$name} = $content->get_openapi_schema(
                $api,
            );

            if ($content instanceof requirable_object && $content->is_required()) {
                $required[] = $name;
            }
        }

        if ($required) {
            $data->required = $required;
        }

        return $data;
    }
}
