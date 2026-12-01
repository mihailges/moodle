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
// along with Moodle.  If not, see <https://www.gnu.org/licenses/>.

namespace core_user\route\schema;

use core\param;
use core\router\schema\objects\scalar_type;
use core\router\schema\objects\schema_object;
use core\router\schema\objects\type_base;
use core\router\schema\referenced_object;
use core\router\schema\specification;

/**
 * The schema of a request to create a user.
 *
 * @package    core_user
 * @copyright  Meirza Arson <meirza.arson@moodle.com>
 * @license    https://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class user_creation extends schema_object implements referenced_object {
    /** @var array The value of each optional field with a default, used when it is omitted */
    public const DEFAULTS = [
        'authenticationMethod' => 'manual',
        'confirmed' => true,
        'suspended' => false,
        'timeZonePreference' => null,
        'generatePassword' => false,
    ];

    /**
     * Constructor.
     *
     * @param mixed[] ...$extra
     */
    public function __construct(...$extra) {
        $extra['content'] = [
            'username' => new scalar_type(param::USERNAME, required: true),
            'firstName' => new scalar_type(param::NOTAGS, required: true),
            'lastName' => new scalar_type(param::NOTAGS, required: true),
            'email' => new scalar_type(param::EMAIL, required: true),
            'mailFormat' => new scalar_type(param::INT, description: 'Email format preference: 0 for plain text, 1 for HTML.'),
            'mailDisplay' => new scalar_type(
                param::INT,
                description: 'Email visibility preference: 0 for hidden, 1 for everyone, 2 for course members.',
            ),
            'idnumber' => new scalar_type(param::RAW),
            'firstNamePhonetic' => new scalar_type(param::NOTAGS),
            'lastNamePhonetic' => new scalar_type(param::NOTAGS),
            'middleName' => new scalar_type(param::NOTAGS),
            'alternateName' => new scalar_type(param::NOTAGS),
            'language' => new scalar_type(param::LANG),
            'calendarType' => new scalar_type(
                param::PLUGIN,
                description: 'Calendar type preference. An empty value follows the site calendar.',
            ),
            'authenticationMethod' => new scalar_type(param::AUTH),
            'confirmed' => new scalar_type(param::BOOL),
            'suspended' => new scalar_type(param::BOOL),
            'profileImageAlt' => new scalar_type(param::TEXT),
            'timeZonePreference' => new scalar_type(param::TIMEZONE),
            'profile' => new schema_object(content: [
                'city' => new scalar_type(param::TEXT),
                'country' => new scalar_type(param::ALPHA),
                'institution' => new scalar_type(param::TEXT),
                'department' => new scalar_type(param::TEXT),
                'address' => new scalar_type(param::TEXT),
                'description' => new scalar_type(param::RAW),
                'phone' => new scalar_type(param::NOTAGS),
                'mobilePhone' => new scalar_type(param::NOTAGS),
            ]),
            'password' => new scalar_type(param::RAW),
            'generatePassword' => new scalar_type(param::BOOL),
            'sendPasswordEmail' => new scalar_type(param::BOOL),
        ];

        parent::__construct(...$extra);
    }

    #[\Override]
    public function validate_data(mixed $data) {
        // The values are checked but not changed, for example true is not turned into 1.
        $this->validate_as_root($data);

        return $data;
    }

    #[\Override]
    protected function validate_field(string $key, type_base $type, mixed $value, array $path, array &$errors): mixed {
        // Only a field whose default is null may be sent as null.
        if ($value === null && !(array_key_exists($key, self::DEFAULTS) && self::DEFAULTS[$key] === null)) {
            $errors[] = $this->get_invalid_value_error($path);
            return null;
        }

        return parent::validate_field($key, $type, $value, $path, $errors);
    }

    #[\Override]
    public function get_openapi_description(
        specification $api,
        ?string $path = null,
    ): ?\stdClass {
        $data = parent::get_openapi_description($api, $path);
        $data->additionalProperties = false;
        $data->properties->profile->additionalProperties = false;
        $data->properties->timeZonePreference->type = ['string', 'null'];
        $data->properties->password->writeOnly = true;
        foreach (self::DEFAULTS as $field => $default) {
            $data->properties->{$field}->default = $default;
        }
        $data->properties->sendPasswordEmail->default = true;

        return $data;
    }
}
